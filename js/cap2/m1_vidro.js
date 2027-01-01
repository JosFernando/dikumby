// Capítulo 2, missão 1, segunda metade: a marmita passa pelo postigo, a Lueji desenha o plano no vidro embaciado, e a tarde acaba na rua
// de trás, sentado num caixote a comer ginguba e a contar as voltas do guarda. Os gestos são os de sempre: a mão vai mesmo à coisa.
import * as THREE from 'three';
import { col } from '../geo.js';
import { dedo, mao, maoLivre, noSitio } from '../gente/maos.js';
import { gesto, inclina } from '../gente/gestos.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { objecto } from '../gente/aderecos.js';
import { Montagem } from '../civica/palco.js';
import { Fita, Muda, Planos, V, guiado, pede, sossego, vaiPara } from '../cap1/cenas.js';
import { chave } from '../cap1/m3_pecas.js';
import { ALCA } from './marmita.js';
import { BANCA, CHAO, FONE } from './comarca.js';
import { ALTO } from '../interior.js';
import { naSala, paraRua, passeia, semFicarDentro, semFone } from '../missoes/luz_ajuda.js';
import { DED, LUE, comprometido, diz } from '../missoes/golpe.js';
import { Vigias } from '../missoes/vigias.js';
import { P0 } from '../missoes/fuga_sitios.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { RUA, cena, dentro, guardas, larga, praca } from './m1_visita.js';
const { sin, cos, atan2, hypot, PI, min, max, abs, floor } = Math, CIMA = V(0, 1, 0), LADO = V(1, 0, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), P = V(), D = V(), F = V(), E = V(), TU = 'Tu', GUA = 'Guarda', BIN = 'Tia Bina', TOM = 'Guarda Tomás', Y = CHAO;
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); E.set(cos(y), 0, -sin(y)); }, amor = m => m.escolheu('par') === 'amor' && !comprometido(m.n);

// ---------- Mãos ao balcão ----------
// Empurra para longe com a palma encostada à lata
class Empurra {
  constructor(o, a, { seg = 2.4, meio } = {}) { Object.assign(this, { o, a, seg, meio }); this.p0 = o.position.clone(); this.t = 0; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, T = this.seg; eixos(b); const w = smooth(0, 0.5, t) * (1 - smooth(T - 0.5, T, t)), u = smooth(0.6, T - 0.75, t), o = this.o; inclina(b, lerp(0.2, 0.52, u) * w); o.position.lerpVectors(this.p0, this.a, u); this.meio?.(u); A.copy(o.position).addScaledVector(F, -0.105); A.y += 0.17; mao(b, 'D', A, w, P.copy(F), D.copy(CIMA).addScaledVector(F, 0.15), 0.7, true); if (t >= T) { this.feito = true; maoLivre(b, 'D'); } }
}
// Puxa pela asa para o lado de cá: primeiro a direito, pelo postigo, e só depois para a frente de quem puxa. fica: a mão descansa na asa
class Puxa {
  constructor(o, via, a, { seg = 2.6, meio } = {}) { Object.assign(this, { o, via, a, seg, meio }); this.p0 = o.position.clone(); this.t = 0; this.solta = false; this.s = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, o = this.o; eixos(b); if (this.solta) this.s += dt; const w = smooth(0, 0.55, t) * (1 - smooth(0, 0.5, this.s)), u = smooth(0.65, T * 0.62, t), v = smooth(T * 0.56, T, t); inclina(b, lerp(0.56, 0.24, max(u * 0.55, v)) * w); o.position.lerpVectors(this.p0, this.via, u); if (v > 0) o.position.lerp(this.a, v); this.meio?.(t, u, v);
    A.copy(o.position); A.y += ALCA + 0.012; b.fecha?.((b.fechada || 0) | 1); mao(b, 'E', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(BAIXO, 0.15), 0.4, true); if (this.s >= 0.5) { this.feito = true; maoLivre(b, 'E'); }
  }
}
// Uma mão no vidro: espalmada ou só com um dedo. a: onde está; quem a manda muda-lhe o sítio e ela vai atrás
const QV = new THREE.Quaternion();
class NoVidro {
  constructor(lado, { dobra = 0.5, dedo = false } = {}) { this.lado = lado; this.dobra = dobra; this.dedo = dedo; this.a = V(); this.p = V(); this.w = 0; this.on = false; }
  passo(b, dt) {
    this.w = clamp(this.w + (this.on ? dt : -dt) / 0.6, 0, 1); if (!this.w) { if (this.usa) { this.usa = false; maoLivre(b, this.lado); } return; } const w = smooth(0, 1, this.w); if (!this.usa) { this.usa = true; this.p.copy(this.a); } this.p.lerp(this.a, min(1, dt * 14)); eixos(b); inclina(b, this.dobra * w); b.bones[2].quaternion.multiply(QV.setFromAxisAngle(CIMA, (this.lado === 'E' ? -0.4 : 0.4) * w)); /* o ombro dessa mão vai à frente */ if (!this.dedo) b.bones[4].quaternion.multiply(QV.setFromAxisAngle(LADO, -0.34 * w)); /* e a cabeça levanta-se para o outro lado do vidro */ A.copy(this.p).addScaledVector(F, -0.06 * (1 - w));
    if (this.dedo) { b.fecha?.((b.fechada || 0) | (this.lado === 'D' ? 2 : 1)); dedo(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(F, 0.35), D.copy(F).addScaledVector(CIMA, 0.35), 0.2); } else mao(b, this.lado, A.addScaledVector(F, -0.02), w, P.copy(F), D.copy(CIMA), 0.9, true);
  }
}

// ---------- O desenho no vidro ----------
// Traços em metros, nas medidas da sala; lêem-se do lado de quem visita. Três partes: a grade da vala, o carro a puxá-la e a hora
const roda = (x, y, r) => Array.from({ length: 11 }, (_, i) => [x + cos(i / 10 * 2 * PI) * r, y + sin(i / 10 * 2 * PI) * r]), DESENHO = [
  [[[-1.93, 1.14], [-1.93, 1.3], [-1.75, 1.3], [-1.75, 1.14], [-1.93, 1.14]], [[-1.885, 1.3], [-1.885, 1.14]], [[-1.84, 1.3], [-1.84, 1.14]], [[-1.795, 1.3], [-1.795, 1.14]]],
  [[[-1.75, 1.215], [-1.585, 1.18]], [[-1.585, 1.15], [-1.585, 1.205], [-1.545, 1.21], [-1.52, 1.25], [-1.455, 1.25], [-1.43, 1.205], [-1.4, 1.195], [-1.4, 1.15], [-1.585, 1.15]], roda(-1.54, 1.145, 0.018), roda(-1.445, 1.145, 0.018)],
  [[[-1.75, 1.405], [-1.735, 1.425], [-1.705, 1.42], [-1.705, 1.39], [-1.75, 1.345], [-1.7, 1.345]], [[-1.67, 1.405], [-1.655, 1.425], [-1.625, 1.42], [-1.625, 1.39], [-1.67, 1.345], [-1.62, 1.345]], [[-1.59, 1.43], [-1.59, 1.345]], [[-1.59, 1.385], [-1.565, 1.395], [-1.545, 1.385], [-1.545, 1.345]]],
];
class Desenho {
  constructor(s) { this.s = s; this.bafo = 0; this.some = 0; this.T = []; this.q = 0; }
  pinta() {
    const v = this.s.vidro, { bafo, some, T } = this; v.pinta((c, px) => {
      const X = x => (x - v.x0) * px, Z = y => (v.y1 - y) * px, k = bafo * (1 - some); if (k > 0.01 && c.createRadialGradient) { c.save(); c.translate(X(-1.665), Z(1.275)); c.scale(1.45, 1); const r = 0.25 * px, G = c.createRadialGradient(0, 0, r * 0.25, 0, 0, r); if (G?.addColorStop) { G.addColorStop(0, `rgba(222,232,230,${0.44 * k})`); G.addColorStop(0.7, `rgba(222,232,230,${0.34 * k})`); G.addColorStop(1, 'rgba(222,232,230,0)'); c.fillStyle = G; } c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); }
      c.strokeStyle = `rgba(20,40,44,${0.72 * (1 - some)})`; c.lineWidth = 0.009 * px; c.lineCap = c.lineJoin = 'round'; for (const L of T) { c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(X(x), Z(y)) : c.moveTo(X(x), Z(y))); c.stroke(); }
    });
  }
  // Segue os traços de uma parte com a ponta do dedo. em(x, y): põe lá o dedo
  async faz(m, i, em, vel = 0.42) { for (const L of DESENHO[i]) { const N = [[...L[0]]]; em(...L[0]); await m.dorme(0.14); this.T.push(N); for (let j = 1; j < L.length; j++) { const a = L[j - 1], b = L[j], d = hypot(b[0] - a[0], b[1] - a[1]); let u = 0; N.push([...a]); await m.espera(dt => { u = min(1, u + (dt || 0) * vel / d); N[N.length - 1] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; em(...N[N.length - 1]); if ((this.q -= dt || 0) < 0 || u >= 1) { this.q = 0.05; this.pinta(); } return u >= 1; }); } } }
}

// ---------- 5. O vidro ----------
// A câmara vê de um lado para o outro do vidro: entre ela e quem fala há sempre a parede da rede, que não a pode empurrar
class PelaRede extends Planos { ve(a, b, f, o) { return super.ve(a, b, f, { livre: true, ...o }); } }
export async function vidro(m) {
  const K = cena(m), { g, n, p } = m, { S } = K, s = n.dentro, W = (x, y, z) => s.mundo(x, y, z), em2 = (x, z) => { const v = W(x, 0, z); return [v.x, v.z]; }, L = K.LV ||= new PelaRede(m, { y: ALTO, yaw: 0, p: em2 }), ponto = (x, z) => { const v = W(x, 0, z); return { x: v.x, y: ALTO, z: v.z }; }, M = K.M, X = P0.banco[0]; if (!K.preso) { K.preso = 1; semFicarDentro(m, ['parla'], () => RUA); } m.semPolicia();
  const lue = K.lue = naSala(m, s, 'luejip', X, -0.79, 0, { nome: LUE, senta: 0.37 }), CP = V(), CL = V(), f1 = new Fita(), f2 = new Fita(), eu = { U: null, v: new NoVidro('E', { dobra: 0.7 }), d: 0, dq: 0 }, ela = { U: null, v: new NoVidro('D', { dobra: 0.62, dedo: true }), d: 0, dq: 0 }; K.maos = [eu, ela]; let fl = '', gua = null;
  const passo = (o, b, dt) => { o.d = damp(o.d, o.dq, 4, dt); if (o.d > 0.01) inclina(b, o.d * (1 - o.v.w)); o.U?.passo(b, dt); if (o.U?.feito) o.U = null; o.v.passo(b, dt); };
  lue.aposPose = (b, dt) => { p.b.bones[4].getWorldPosition(CP); f2.passo(b, dt, gua ? null : CP, fl === LUE && !ela.U && !ela.v.w ? 1 : 0); passo(ela, b, dt); }; m.noFim(() => { if (!lue.gone) lue.aposPose = null; });
  // O gesto acaba, ou dá-se por feito se ninguém o pode ver
  const acaba = async (o, e) => { let t = 0; await m.espera(dt => { t += dt || 0; const u = o.U; if (u && e && t > 0.4 && (!e._b || !e.visto)) u.passo(e._b || p.b, dt || 0); return !o.U || t > 9; }); o.U = null; }, falas = async Q => { for (const [q, t] of Q) { fl = q; await m.fala(q, t); } fl = ''; };
  await m.dorme(0.3); m.junto((async () => { lue.gesto(POSE.acena, 2.6); diz(m, lue, 'Aqui! Cadeira dois!', 2.8); })());
  await m.usa(ponto(-1.28, 0.8), 'Pousar a marmita no balcão', 0, { r: 1.15, alt: 1.5, txt: 'Leva a marmita à cadeira 2' }); m.obj(''); L.ve([-0.62, 2.12, 1.62], [-1.25, 1.02, 0.25], 44, { ate: [-0.7, 2.0, 1.5], seg: 12 }); await guiado(m, G => vaiPara(m, G, ponto(-1.24, 0.72), PI, 1.3, 3)); const c = W(-1.12, 0.986, 0.24); await larga(m, { x: c.x, y: c.y, z: c.z, yaw: PI / 2 }, { dobra: 0.4 });
  await pede(m, 'senta', 'Sentar à frente da Lueji'); const q = W(X, 0, 0.79), pe = W(X + 0.5, 0, 0.98); await S.senta({ x: q.x, z: q.z, y: ALTO, h: 0.46, yaw: PI, px: pe.x, pz: pe.z, s }, (b, dt) => { if (lue._b) lue._b.bones[4].getWorldPosition(CL); f1.passo(b, dt, lue._b ? CL : null, fl === TU && !eu.U && !eu.v.w ? 1 : 0); passo(eu, b, dt); });
  const dela = (k = 0) => L.ve([-2.12 + k * 0.05, 1.33, 0.62], [-1.5, 1.14, -0.9], 38, { ate: [-2.0 + k * 0.05, 1.31, 0.56], seg: 12, dura: 0.04 }), minha = () => L.ve([-2.08, 1.36, -0.6], [-1.55, 1.12, 0.95], 40, { ate: [-1.98, 1.34, -0.55], seg: 10, dura: 0.04 }), tampo = () => L.ve([-1.0, 1.84, 0.86], [-1.2, 1.1, 0.02], 48, { ate: [-1.0, 1.78, 0.8], seg: 8 });
  dela(); await falas([[LUE, 'Vieste mesmo.'], [TU, amor(m) ? 'E trouxe o almoço, amor.' : 'E trouxe o almoço.']]); tampo();
  // O postigo abre com a marmita a passar e volta a cair atrás dela
  await pede(m, 'empurra', 'Empurrar a marmita pelo postigo'); const lz = () => M.position.z - s.O.z, abre = () => { const d = 0.084 - lz(); s.postigo(clamp(atan2(max(0, d), 0.055) / 1.52, 0, 1)); }; g.audio.ruido?.('o_metal', 0.22); eu.U = new Empurra(M, W(-1.12, 0.986, 0.05), { meio: abre }); await acaba(eu);
  let cai = -1; const pu = ela.U = new Puxa(M, W(-1.12, 0.986, -0.26), W(-1.42, 0.986, -0.3), { meio: (t, u, v) => { if (v < 1) return abre(); cai = 0; pu.meio = null; } }); m.junto(m.espera(dt => { if (cai < 0) return false; if (!cai) g.audio.golpe?.('chapa', 0.12, M.position.x, M.position.y + 0.2, M.position.z); cai += dt || 0; s.postigo(max(0, 0.95 * Math.exp(-cai * 3.4) * abs(cos(cai * 7)))); return cai > 1.6; }));
  await m.dorme(1.1); dela(); { let t = 0; await m.espera(dt => { t += dt || 0; if (!lue._b || !lue.visto) pu.passo(lue._b || p.b, dt || 0); return pu.t >= pu.seg || t > 6; }); } M.position.copy(pu.a); s.postigo(0);
  await falas([[LUE, 'É da minha mãe. Conheço esta tampa.'], [LUE, m.escolheu('marmita') === 'fogo' ? 'E gindungo até ao céu. Obrigada.' : 'E na conta certa. Foste tu?']]); pu.solta = true; minha(); const r = await m.conversa(lue, LUE, ['E tu? Dormes?'], [{ t: 'Durmo mal. Falta alguém.', v: 1 }, { t: 'Durmo quando saíres daí.', v: 2 }]); dela(1); await falas([[LUE, r === 1 ? 'Então ouve, que isso tem remédio.' : 'Então ouve, que vais dormir cedo.']]); m.mod.esc.sono = r;
  // O plano, em voz baixa e com o dedo
  m.junto(m.fala(LUE, 'Chega-te ao vidro. Não olhes para o guarda.')); await pede(m, 'vidro', 'Chegar ao vidro'); eu.dq = 0.34; L.ve([-2.2, 1.42, 0.98], [-1.64, 1.26, -0.15], 34, { ate: [-2.1, 1.4, 0.9], seg: 20 }); const R = new Desenho(s), poe = (x, y) => { const v = W(x, y, -0.004); ela.v.a.copy(v); };
  ela.dq = 0.5; await m.dorme(0.7); g.audio.ruido?.('o_sopro', 0.16); { let t = 0; await m.espera(dt => { t += dt || 0; R.bafo = smooth(0.1, 1.5, t); R.pinta(); return t > 1.6; }); } poe(-1.93, 1.14); ela.v.on = true; ela.dq = 0; await m.dorme(0.6);
  await Promise.all([R.faz(m, 0, poe), falas([[LUE, 'Na vala das traseiras há uma grade podre.']])]); await Promise.all([R.faz(m, 1, poe), falas([[LUE, 'Um puxão de carro e sai inteira.']])]); await Promise.all([R.faz(m, 2, poe), falas([[LUE, 'Às dez o gerador tosse e a luz vai abaixo.']])]);
  await falas([[TU, 'Escreves ao contrário?'], [LUE, 'Cinco anos de caixa dão para isto.']]);
  // O guarda passa por trás dela: a mão de quem joga tapa o desenho. Se não tapar, ela apaga-o com a manga
  gua = s.guarda?.e || s.guarda; const vai = gua?.pos ? passeia(m, gua, [em2(2.6, -2.3), em2(-0.9, -2.25)], 1.25, 0) : m.dorme(5); m.junto(vai.catch?.(() => {}) || vai); ela.v.dedo = false; const meio = W(-1.65, 1.225, 0); ela.v.a.copy(meio); ela.v.a.z -= 0.012; eu.v.a.copy(meio); eu.v.a.z += 0.012; m.junto(m.fala(LUE, 'Vem aí. Tapa isso!')); let t = 0, tapou = false;
  await m.espera(dt => { t += dt || 0; if (t > 0.4 && n.accao('cap:tapa', 'Pôr a mão no vidro', { d: -3, tecla: 'E', sempre: true })) return tapou = true; return t > 7; }); eu.dq = 0; if (tapou) { eu.v.on = true; g.audio.ruido?.('o_toque', 0.3); } L.ve([-2.5, 1.44, 0.72], [-1.5, 1.24, -0.75], 42, { ate: [-2.42, 1.42, 0.66], seg: 9 });
  const apaga = async () => { const x0 = ela.v.a.x; let u = 0; await m.espera(dt => { u += (dt || 0) / 1.5; ela.v.a.x = x0 + sin(u * 11) * 0.17; ela.v.a.y = meio.y + 0.07 * cos(u * 5); R.some = max(R.some, smooth(0.05, 1, u)); if ((R.q -= dt || 0) < 0 || u >= 1) { R.q = 0.05; R.pinta(); } return u >= 1; }); ela.v.on = false; }; if (!tapou) await apaga();
  let bafo = tapou; m.junto(m.espera(dt => { /* o bafo vai secando sozinho */ if (!bafo) return true; R.some = min(0.6, R.some + (dt || 0) * 0.075); if ((R.q -= dt || 0) < 0) { R.q = 0.1; R.pinta(); } return false; })); { let w = 0; await m.espera(dt => (w += dt || 0) > 5 || !gua?.pos || hypot(gua.pos.x - W(-0.9, 0, 0).x, gua.pos.z - W(0, 0, -2.25).z) < 0.5); } await falas([[GUA, 'Tudo bem aí na dois?'], [TU, amor(m) ? 'Tudo. É só saudade.' : 'Tudo. É só conversa.'], [GUA, 'Cinco minutos.']]); if (gua?.pos) m.junto(passeia(m, gua, [em2(-3.4, -2.25), em2(-3.7, -2.4)], 1.1, 0.6)); await m.dorme(1); bafo = false; if (tapou) { eu.v.on = false; await apaga(); await falas([[LUE, 'Tens a mão quente.']]); } else await falas([[LUE, 'Ficou na cabeça?'], [TU, 'Ficou.']]); eu.v.on = ela.v.on = false; gua = null;
  dela(); await falas([[LUE, 'Hoje não. Primeiro conta as voltas do guarda.'], [LUE, 'Lá atrás, na rua. Até a noite cair.']]); minha(); await falas([[TU, amor(m) ? 'E depois venho-te buscar.' : 'E depois vimos-te buscar.']]); dela(1); await falas([[GUA, 'Acabou a visita!'], [LUE, 'Quando ouvires tossir às dez, sou eu à espera.']]);
  await pede(m, 'levanta', 'Levantar'); L.solta(); p.cam.t = null; await S.levanta(); lue.gesto(POSE.acena, 4); diz(m, lue, amor(m) ? 'Vai com cuidado, amor.' : 'Vai com cuidado.', 2.8);
  await m.usa(ponto(2.9, 2.8), 'Sair do parlatório', 0, { r: 1.25, alt: 1.5, txt: 'Sai pela porta das visitas' }); m.obj(''); L.ve([0.9, 1.7, 0.9], [2.85, 1.15, 3.2], 46, { ate: [1.1, 1.68, 1.15], seg: 4, dura: 0.5 }); await guiado(m, async G => { const a = ponto(2.9, 3.05); await vaiPara(m, G, a, 0, 1.4, 2.5); gesto(g, 'mexe', { seg: 0.8, alvo: W(3.26, 1.06, 3.6) }); await m.dorme(0.45); g.audio.porta?.('ferroAbre', a.x, ALTO + 1, a.z); }); g.fade(1); await m.dorme(0.5); L.solta(); foraDoParlatorio(m);
}
// Cá fora, com a porta a fechar-se atrás. Tudo o que era da sala fica na sala
function foraDoParlatorio(m) { const K = cena(m), g = m.g; if (K.lue) { m.some(K.lue); K.lue = null; } if (K.M) { m.tiraCoisa(K.M); K.M = null; } K.LV = null; guardas(m); paraRua(m, RUA, RUA.yaw); g.fade(0); let t = 0; K.X?.folha(1); m.junto(m.espera(dt => { t += dt || 0; K.X?.folha(1 - smooth(0.5, 1.3, t)); return t > 1.4; })); }

// ---------- 6. A ronda ----------
// Do tabuleiro para o bolso
class AoBolso {
  constructor(m, o, lado = 'D') { Object.assign(this, { m, o, lado }); this.p0 = o.position.clone(); this.t = 0; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, s = this.lado === 'D' ? -1 : 1, o = this.o; eixos(b); const w = smooth(0, 0.4, t) * (1 - smooth(1.5, 1.85, t)), u = smooth(0.5, 1.2, t); inclina(b, 0.24 * w * (1 - u)); B.copy(b.root.position).addScaledVector(E, 0.19 * s).addScaledVector(F, 0.04); B.y += 0.9; o.position.lerpVectors(this.p0, B, u); o.position.y += sin(PI * u) * 0.08; if (u > 0.93 && o.visible) { o.visible = false; this.m.g.audio.ruido?.('o_pano', 0.3); } A.copy(o.position); A.y += 0.03; b.fecha?.((b.fechada || 0) | (s < 0 ? 2 : 1)); mao(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(E, -0.2 * s), D.copy(F).addScaledVector(BAIXO, 0.3 + u), 0.35, true); if (t >= 1.85) { this.feito = true; maoLivre(b, this.lado); } }
}
const VENDA = { x: 1249.9, z: -688.4 }, LUGAR = { x: 1249.55, z: -688.45, h: 0.42 }, PASSA = 1249, BOCA = V(0, 0.045, 0.13);
// A venda da Tia Bina: dois caixotes de grade para sentar, a banca da ginguba, o fogareiro e o guarda-sol
function venda(m) {
  const g = m.g, y = m.chao(VENDA.x, VENDA.z), k = new Montagem(g, VENDA.x, y, VENDA.z, 0), pau = '#8a5f38', esc = '#5a3d24', gin = [col('#b9793f'), col('#a5652f'), col('#c98a4d')]; k.y = y;
  for (const [x, w] of [[-0.35, 0.56], [0.42, 0.56]]) { for (const h of [0.03, 0.16, 0.29]) for (const s of [-1, 1]) { k.caixa(x, h, s * 0.16, w, 0.09, 0.018, pau); k.caixa(x + s * (w / 2 - 0.01), h, 0, 0.018, 0.09, 0.32, pau); } for (const a of [-1, 1]) for (const s of [-1, 1]) k.caixa(x + a * (w / 2 - 0.035), 0, s * 0.14, 0.04, 0.4, 0.03, esc); for (let i = 0; i < 4; i++) k.caixa(x, 0.4, -0.12 + i * 0.08, w, 0.018, 0.068, i % 2 ? pau : '#7c5430'); }
  /* a banca, do lado da Tia Bina */ k.caixa(1.15, 0.56, 0.42, 0.72, 0.03, 0.46, pau); for (const a of [-1, 1]) for (const s of [-1, 1]) k.caixa(1.15 + a * 0.31, 0, 0.42 + s * 0.18, 0.04, 0.56, 0.04, esc); k.solido(1.15, 0, 0.42, 0.7, 0.62, 0.44); k.a.lathe(1.0, 0.42, [[0.001, 0.592], [0.1, 0.592], [0.17, 0.655], [0.163, 0.658], [0.001, 0.63]], 18, col('#d8dcdd')); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.145 * Math.sqrt(i / 46); k.a.sphere(1.0 + cos(a) * r, 0.645 + (1 - r / 0.145) * 0.035, 0.42 + sin(a) * r, 0.011, 0.008, 0.008, gin[i % 3], null, 5, 4); }
  for (let i = 0; i < 4; i++) cartucho(k.a, 1.3 + (i % 2) * 0.1, 0.59, 0.33 + floor(i / 2) * 0.13); k.quadro(1.15, 0.36, 0.655, 0, 0.66, 0.3, (c, W, H) => { c.fillStyle = '#e9e2cf'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8c2018'; c.font = `400 ${H * 0.42}px "Lilita One","Arial Black",Impact,sans-serif`; c.fillText('GINGUBA', W / 2, H * 0.34, W * 0.9); c.fillStyle = '#23272b'; c.font = `700 ${H * 0.3}px "Saira Condensed","Arial Narrow",Arial,sans-serif`; c.fillText('cartucho 100 Kz', W / 2, H * 0.74, W * 0.9); }, { px: 300 });
  /* o guarda-sol */ const X0 = 1.28, Z0 = -0.42; k.tubo([[X0, 0, Z0], [X0, 2.36, Z0]], 0.022, '#d5d8da'); k.caixa(X0, 0, Z0, 0.34, 0.09, 0.34, '#3a3d40'); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, b = (i + 1) / 8 * 2 * PI, c = col(i % 2 ? '#e2b13c' : '#1f7a8c'), q = (w, r, h) => [X0 + cos(w) * r, h, Z0 + sin(w) * r]; k.a.quad(q(a, 1.25, 2.12), q(b, 1.25, 2.12), q(b, 0.02, 2.46), q(a, 0.02, 2.46), [cos(a), 2.6, sin(a)].map(v => v / 2.8), [0, 0, 1, 0, 1, 1, 0, 1], c); k.a.quad(q(a, 0.02, 2.45), q(b, 0.02, 2.45), q(b, 1.25, 2.11), q(a, 1.25, 2.11), [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], c.map(v => v * 0.6)); }
  k.acaba(); k.mostra(true);
  /* o candeeiro a petróleo, que a Tia Bina acende quando escurece */ const L = V(VENDA.x + 1.4, y + 0.59, VENDA.z + 0.56), vidro = m.coisa(b => { b.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.055, 0.02], [0.05, 0.06], [0.022, 0.075], [0.022, 0.09]], 14, col('#c8391f')); b.lathe(0, 0, [[0.03, 0.235], [0.034, 0.25], [0.012, 0.27], [0.001, 0.272]], 12, col('#8a9096')); for (const s of [-1, 1]) b.tube([[s * 0.046, 0.05, 0], [s * 0.056, 0.16, 0], [s * 0.03, 0.25, 0]], 0.003, 5, col('#8a9096')); }, L.x, L.y, L.z), fogo = m.coisa(b => b.sphere(0, 0.15, 0, 0.026, 0.058, 0.026, [7.5, 3.9, 1.3], null, 10, 8), L.x, L.y, L.z); fogo.material = g.M.neon; fogo.castShadow = false; fogo.visible = false; vidro.receiveShadow = true;
  k.acende = () => { fogo.visible = true; let on = true; m.noFim(() => { on = false; }); m.junto(m.espera(() => { if (on) g.fx.lume?.(L.x - 0.5, L.y + 0.75, L.z + 0.35, 7.5, [2.5, 1.35, 0.6]); return !on; })); };
  m.noFim(() => k.tira()); return k;
}
// Um cartucho de papel com ginguba, a prumo, de boca para cima
function cartucho(b, x = 0, y = 0, z = 0) { b.lathe(x, z, [[0.001, y], [0.006, y], [0.032, y + 0.115], [0.029, y + 0.115], [0.02, y + 0.09]], 12, col('#efe7d2')); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.022 * Math.sqrt(i / 9); b.sphere(x + cos(a) * r, y + 0.106 + (i % 3) * 0.004, z + sin(a) * r, 0.009, 0.007, 0.007, col(i % 2 ? '#b9793f' : '#a5652f'), null, 5, 4); } }
// Tira uma ginguba do cartucho e leva-a à boca
class Petisca {
  constructor(m, c) { this.m = m; this.c = c; this.t = 0; this.o = m.coisa(b => b.sphere(0, 0, 0, 0.0095, 0.0075, 0.0075, col('#b9793f'), null, 6, 5), 0, -50, 0); this.o.visible = false; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, T = 2.5; eixos(b); const w = smooth(0, 0.4, t) * (1 - smooth(T - 0.45, T, t)), u = smooth(0.6, 1.25, t) * (1 - smooth(1.55, 2.05, t)); b.root.updateMatrixWorld(true); A.copy(this.c.position); A.y += 0.13; b.bones[4].localToWorld(B.copy(BOCA)); A.lerp(B, u); this.o.visible = t > 0.55 && t < 1.42; mao(b, 'D', P.copy(A).addScaledVector(E, -0.03).clone(), w, D.copy(BAIXO).lerp(F.clone().negate(), u).clone(), E.clone().multiplyScalar(0.5).addScaledVector(F, 0.5 * (1 - u)).addScaledVector(CIMA, u), 0.25, true); this.o.position.copy(A); if (t > 1.4 && !this.ja) { this.ja = 1; this.m.g.audio.ruido?.('o_come', 0.28); } if (t > 1.5) b.bones[4].rotateX(sin(t * 15) * 0.02); if (t >= T) { this.feito = true; this.m.tiraCoisa(this.o); maoLivre(b, 'D'); } }
}
// O caderno: a capa na mão esquerda e os riscos que se vão fazendo com a caneta
function caderno(m) {
  const c = document.createElement('canvas'); c.width = 240; c.height = 320; const k = c.getContext('2d'), T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const pinta = n => { if (!k?.fillRect) return; k.fillStyle = '#f4efdf'; k.fillRect(0, 0, 240, 320); k.strokeStyle = '#a9c0cc'; k.lineWidth = 1.5; for (let i = 1; i < 9; i++) { k.beginPath(); k.moveTo(0, i * 34 + 6); k.lineTo(240, i * 34 + 6); k.stroke(); } k.strokeStyle = '#1f3fa0'; k.lineWidth = 6; k.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = clamp(n - i, 0, 1); if (!u) continue; k.beginPath(); k.moveTo(64 + i * 42, 92); k.lineTo(58 + i * 42, 92 + 92 * u); k.stroke(); } T.needsUpdate = true; }; pinta(0);
  const o = m.coisa(b => { b.box(-0.058, -0.078, -0.007, 0.058, 0.078, -0.001, col('#2b2f33'), null, true); b.box(-0.055, -0.075, -0.001, 0.055, 0.075, 0, col('#f4efdf')); }, 0, -50, 0), M = m.g.M.quadro(T), f = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.148), M); f.position.z = 0.0012; o.add(f); const pen = m.coisa(b => { b.tube([[0, 0, 0], [0, 0.012, 0]], [0.0012, 0.0034], 6, col('#8a9096')); b.tube([[0, 0.012, 0], [0, 0.13, 0]], 0.004, 7, col('#1f3fa0')); }, 0, -50, 0); o.visible = pen.visible = false; m.noFim(() => { f.geometry.dispose(); T.dispose(); M.dispose(); }); return { o, pen, pinta, n: 0 };
}
const MY = V(), MZ = V(), MX = V(), MM = new THREE.Matrix4();
class Risca {
  constructor(m, c) { this.m = m; this.c = c; this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = 2.3, { o, pen } = this.c; eixos(b); const w = smooth(0, 0.4, t) * (1 - smooth(T - 0.4, T, t)), u = smooth(0.85, 1.3, t); o.visible = pen.visible = w > 0.06; /* à frente do peito, virado para os olhos */ B.copy(b.root.position).addScaledVector(F, 0.3).addScaledVector(E, 0.02); b.bones[2].getWorldPosition(A); B.y = lerp(A.y - 0.2, A.y + 0.02, w); MZ.copy(F).multiplyScalar(-0.62).addScaledVector(CIMA, 0.78).normalize(); MX.copy(E).negate(); MY.crossVectors(MZ, MX); MM.makeBasis(MX, MY, MZ); o.quaternion.setFromRotationMatrix(MM); o.position.copy(B); this.c.pinta(this.c.n + u);
    mao(b, 'E', A.copy(B).addScaledVector(E, 0.05).addScaledVector(MZ, -0.022), w, P.copy(MZ), D.copy(MX).multiplyScalar(0.8).addScaledVector(MY, 0.5), 0.5, true); const x = (64 + this.c.n * 42 - 6 * u) / 240 - 0.5, y = 0.5 - (92 + 92 * u) / 320; A.copy(B).addScaledVector(MX, x * 0.108).addScaledVector(MY, y * 0.148).addScaledVector(MZ, 0.002 + 0.03 * (1 - smooth(0.6, 0.85, t)) + 0.04 * smooth(1.35, 1.7, t)); D.copy(MZ).addScaledVector(MY, -0.45).addScaledVector(E, -0.5).normalize(); pen.position.copy(A); pen.quaternion.setFromUnitVectors(CIMA, D);
    mao(b, 'D', A.addScaledVector(D, 0.062).addScaledVector(E, -0.012), w, P.copy(E).addScaledVector(MZ, -0.8), D.copy(F).addScaledVector(E, 0.5).addScaledVector(MZ, -0.2), 0.3, true); b.bones[4].rotateX(0.32 * w); if (u > 0.05 && !this.ja) { this.ja = 1; this.m.g.audio.ruido?.('o_papel', 0.3); } if (t >= T) { this.feito = true; this.c.n++; o.visible = pen.visible = false; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// O telemóvel ao ouvido, com a mão que lá o segura
class AoOuvido { constructor(g) { this.g = g; this.w = 0; this.on = true; this.o = objecto(g, 'telefone'); } passo(b, dt) { this.w = damp(this.w, this.on ? 1 : 0, 7, dt); if (this.o.parent !== b.bones[10]) b.bones[10].add(this.o); noCorpo(b, POSE.telefona, this.w, this.g.time, 0.3); noSitio(b, 'E', 6, this.w); if (!this.on && this.w < 0.05) { this.feito = true; this.o.removeFromParent(); for (const l of ['E', 'D']) maoLivre(b, l); } } }

const noTabuleiro = m => { const K = cena(m), g = m.g; if (K.chaves) return; const k = K.chaves = chave(g); g.scene.add(k); k.rotation.set(-PI / 2, 0, 0.6); k.position.set(1258.37, Y + BANCA.h + 0.014, -600.84); m.noFim(() => k.removeFromParent()); const fo = K.fone = m.coisa(FONE, 1258.19, Y + BANCA.h + 0.008, -600.84); fo.rotation.y = PI - 0.2; K.semFone = semFone(m, 'O telemóvel ficou na banca do portão'); };
export async function ronda(m) {
  const K = guardas(m), { g, n, p } = m, { S, tom, bon } = K, sky = g.sky, L = praca(m); noTabuleiro(m); const fogo = m.escolheu('marmita') === 'fogo';
  await m.vai(1255.3, -606, { txt: 'Sai pelo portão', r: 1.6, pe: true }); await m.usa({ x: 1258.25, y: Y, z: -600.05 }, 'Pegar nas tuas coisas', 0, { r: 1.25, alt: 1.1, txt: 'Vai buscar as chaves e o telemóvel à banca' }); m.obj(''); m.olha(tom, p); tom.face = false; L.ve([1260.4, 1.55, -599.1], [1258.25, 1.0, -600.95], 40, { ate: [1260.1, 1.5, -599.3], seg: 9 }); m.junto(m.falas([[TOM, 'Está aí tudo. Contei duas vezes.'], [TOM, fogo ? 'O Bonifácio ainda está no barril.' : 'O Bonifácio já perguntou pelo jantar.']]));
  await guiado(m, async G => { await vaiPara(m, G, { x: 1258.25, z: -600.24 }, PI, 1.4, 3); for (const [o, l] of [[K.chaves, 'D'], [K.fone, 'E']]) { const u = new AoBolso(m, o, l); let t = 0; G.apos = (b, dt) => u.passo(b, dt); await m.espera(dt => u.feito || (t += dt || 0) > 4); } }); K.semFone?.(); K.semFone = null; await m.lida?.(5); L.solta(); p.cam.t = null; tom.yaw = 0;
  // À volta da prisão, a pé
  const V2 = K.venda = venda(m), y = V2.y, bina = m.pessoa('zunga7', LUGAR.x + 0.78, VENDA.z - 0.05, 0, { nome: BIN, face: false, set: { senta: 0.83 - 0.42, semCesto: true } }), vig = m.pessoa('policia', 1256.5, -672.2, -PI / 2, { nome: GUA, face: false, set: { variante: 2 } }); bina.gesto(POSE.senta, 1e9); const H0 = V(), H1 = V(), f1 = new Fita(), f2 = new Fita(); let fl = '', U = null, U2 = null, mira = null; bina.aposPose = (b, dt) => { p.b.bones[4].getWorldPosition(H1); f2.passo(b, dt, p.sentado || m.dist(bina) < 4 ? H1 : null, fl === BIN && !U2 ? 1 : 0); U2?.passo(b, dt); if (U2?.feito) U2 = null; };
  let anda = true; m.junto((async () => { for (;;) { for (const [x, w] of [[1241.5, 0.2], [1256.5, -0.2]]) { await passeia(m, vig, [[x, -672.2]], 1.15, w); if (!anda) return; await m.dorme(2.4); } } })()); m.noFim(() => { anda = false; });
  const E2 = g.traffic.estac, vagas = on => { if (E2?.reserva) for (let x = 1231; x <= 1270; x += 3) for (const z of [-674.8, -685.2]) E2.reserva(x, z, on); }; vagas(true); m.noFim(() => vagas(false));
  await m.vai(1217.5, -594, { txt: 'Dá a volta à prisão pela esquina', r: 3, pe: true }); await m.vai(1217.5, -672, { txt: 'Segue o muro até à rua de trás', r: 3, pe: true }); const falas = async Q => { for (const [q, t] of Q) { fl = q; await m.fala(q, t); } fl = ''; }, kz = p.money >= 100;
  await m.usa({ x: LUGAR.x + 0.1, y, z: VENDA.z + 0.75 }, 'Falar com a vendedora', 0, { r: 1.6, alt: 1.5, txt: 'Atravessa até à venda da ginguba' }); m.obj(''); const calma = [sossego(m, { x: PASSA, z: -671 }, 10), sossego(m, { x: 1250, z: -687.5 }, 6)], LR = K.LR = new Planos(m, { y, yaw: 0, p: (x, z) => [x, z] }); LR.ve([1247.7, 1.55, -686.35], [1250.0, 0.95, -688.2], 42, { ate: [1247.95, 1.5, -686.5], seg: 12 }); await guiado(m, G => vaiPara(m, G, { x: LUGAR.x + 0.62, z: VENDA.z + 0.85 }, PI, 1.4, 3));
  await falas([[BIN, 'Ginguba torrada! Senta, que a sombra é de graça.']]); await m.conversa(bina, BIN, [kz ? 'Um cartucho são cem.' : 'Hoje é por minha conta. Amanhã pagas.'], [{ t: kz ? 'Um cartucho, tia.' : 'Fico a dever, tia. De verdade.', v: 1 }, { t: 'Um cartucho e dois dedos de conversa.', v: 2 }]); if (kz) n.paga(100, 'Cartucho de ginguba');
  const c = m.coisa(b => cartucho(b), 1251.2, y + 0.59, VENDA.z + 0.33); { const a = V(LUGAR.x + 0.5, y + 0.95, VENDA.z + 0.38); U2 = new Muda(c, a, { seg: 1.7, alto: 0.1, topo: 0.07, dobra: 0.2, lado: 'E' }); let t = 0; await m.espera(dt => { t += dt || 0; if (U2 && (!bina._b || !bina.visto)) U2.passo(bina._b || p.b, dt || 0); return !U2 || t > 4 || U2.t > 1.12; }); }
  // Senta-se no caixote, com o cartucho na mão esquerda
  let noColo = true; const H2 = V(), segura = b => { if (!noColo) return; eixos(b); b.bones[0].getWorldPosition(H2); c.position.copy(H2).addScaledVector(F, 0.33).addScaledVector(E, 0.06); c.position.y += p.sentado ? 0.13 : 0.2; c.rotation.set(0, 0, 0); A.copy(c.position).addScaledVector(E, 0.03); A.y += 0.05; b.fecha?.((b.fechada || 0) | 1); mao(b, 'E', A, 1, P.copy(E).negate(), D.copy(F), 0.35, true); };
  await pede(m, 'caixote', 'Sentar no caixote'); await S.senta({ x: LUGAR.x, z: LUGAR.z, y, h: LUGAR.h, yaw: 0, px: LUGAR.x, pz: LUGAR.z + 0.62 }, (b, dt) => { if (mira) H0.copy(mira.pos).setY(mira.pos.y + 1.5); else if (bina._b) bina._b.bones[4].getWorldPosition(H0); f1.passo(b, dt, U ? null : H0, 0); if (!(U instanceof Risca)) segura(b); else c.position.set(LUGAR.x - 0.02, y + LUGAR.h + 0.02, LUGAR.z + 0.2); U?.passo(b, dt); if (U?.feito) U = null; });
  const largo = () => LR.ve([1250.12, 1.72, -690.5], [1249.0, 0.9, -668], 28, { ate: [1250.0, 1.68, -690.3], seg: 30 }), dois = () => LR.ve([1248.15, 1.35, -686.3], [1249.95, 0.92, -688.4], 40, { ate: [1248.35, 1.32, -686.45], seg: 14 }); largo(); mira = vig;
  // O céu anda: cerca de uma hora por volta, das quatro às sete
  const h0 = sky.hour >= 15 && sky.hour < 17 ? sky.hour : 15.6, h1 = 18.75; sky.so(h0); let feitas = 0, u = 0, on = true; m.junto(m.espera(dt => { if (!on) return true; const q = min(1, (feitas + 0.55) / 3); u = min(q, u + (dt || 0) / 46); sky.hour = lerp(h0, h1, u); sky.envT += (dt || 0) * 3; return false; })); let pet = 3; m.junto(m.espera(dt => { if (!on) return true; if (!U && !fl && (pet -= dt || 0) < 0) { pet = 7 + Math.random() * 4; U = new Petisca(m, c); } return false; }));
  const C = caderno(m), PAPO = [[[BIN, 'Esse aí é um relógio. Só não dá horas.'], [TU, 'Passa sempre por cima da vala?'], [BIN, 'Sempre. E nunca olha para baixo.'], [BIN, 'Queres contar? Risca quando ele lá chegar.']], [[BIN, 'Estás a desenhar ou a contar?'], [TU, 'A matar o tempo.'], [BIN, 'Mata baixinho, que ele ouve.']], [[BIN, 'A grade da vala está podre há anos.'], [TU, 'E ninguém a muda?'], [BIN, 'Pediram outra. Veio um carimbo.']]];
  m.marcaEm({ x: PASSA, y: m.chao(PASSA, -670.4), z: -670.4 }, 1.25, 0.4);
  for (let i = 0; i < 3; i++) {
    let av = 0, tf = 0; if (i) { /* uma volta nova só depois de ele sair de cima da vala */ await m.espera(() => abs(vig.pos.x - PASSA) > 3.6); } m.obj(['Risca uma volta quando o guarda passar na vala', 'Espera que ele volte a passar: falta contar duas', 'Só mais uma volta'][i]); m.junto(falas(PAPO[i])); await m.espera(dt => { tf += dt || 0; if (fl) return false; if (!n.accao('cap:risca', 'Riscar uma volta', { d: -3, tecla: 'E', sempre: true })) return false; if (abs(vig.pos.x - PASSA) < 3) return true; if (g.time > av) { av = g.time + 2.5; diz(m, bina, ['Ainda não…', 'Calma. Deixa-o chegar à vala.'][floor(tf) % 2], 1.9); } return false; });
    U = new Risca(m, C); LR.ve([1250.02, 1.46, -688.42], [1249.5, 0.97, -688.08], 36, { ate: [1249.98, 1.42, -688.38], seg: 3, dura: 0.3 }); { let t = 0; await m.espera(dt => !U || (t += dt || 0) > 4); } U = null; feitas = i + 1; if (i < 2) largo();
  }
  m.semMarca(); m.obj(''); mira = null; dois(); await falas([[BIN, 'Três voltas e a ginguba quase no fim.'], [BIN, 'Olha para cima. Está na hora.']]);
  // Cai a noite e as torres acendem-se
  await m.espera(() => u >= 0.97); const W = new Vigias(m), T = g.city.prisao.torres; W.calmo = () => true; W.farol([T[0][0], Y + 9.1, T[0][1] - 1.95], [[1233, -671.2, 0.3], [1258, -670.9, 0.3]], { raio: 2.5, vel: 4.6 }); W.farol([T[1][0], Y + 9.1, T[1][1] - 1.95], [[1278, -670.8, 0.2], [1243, -671.3, 0.3]], { raio: 2.5, vel: 4.2 }); m.junto(m.espera(dt => { W.update(dt || 0.016); return !anda; })); V2.acende(); g.audio.ruido?.('o_metal', 0.3); mira = vig; LR.ve([1248.75, 1.5, -690.0], [1242.5, 3.3, -668], 50, { ate: [1248.95, 1.62, -690.5], seg: 10 });
  await falas([[BIN, 'Às sete acendem aquilo.'], [BIN, 'Às dez engasga, e fica tudo às escuras.'], [TU, 'Quanto tempo?'], [BIN, 'O tempo de comer um cartucho.']]); mira = null;
  // O Dedé liga
  let toca = true; m.junto((async () => { while (toca) { g.audio.toca?.('u_telefone', { v: 0.45 }); await m.dorme(2); } })()); dois(); await pede(m, 'atende', 'Atender o Dedé'); toca = false; noColo = false; c.position.set(LUGAR.x - 0.02, y + LUGAR.h + 0.02, LUGAR.z + 0.2); for (const l of ['E']) maoLivre(p.b, l); U = null; const AO = U = new AoOuvido(g); m.noFim(() => AO.o.removeFromParent()); LR.ve([1248.35, 1.28, -686.9], [1249.6, 1.0, -688.4], 32, { ate: [1248.45, 1.26, -686.98], seg: 14 });
  await m.falas([[DED, 'Então? Como é que ela está?'], [TU, 'Magra, e a mandar em todos.'], [DED, 'Então está boa. E a grade?'], [TU, 'Podre. Sai com um puxão de carro.'], [DED, 'E tens cabo?'], [TU, 'Não. Mas sei quem tem.']]); AO.on = false; await m.dorme(0.5); m.mod.esc.ronda = 1; on = false; dois(); diz(m, bina, 'Vai pela sombra, que agora é tudo.', 2.8); await pede(m, 'levanta', 'Levantar do caixote'); LR.solta(); p.cam.t = null; await S.levanta(); for (const f of calma) f(); await m.dorme(0.6);
}
// Recomeços
export const naCela = async m => { m.hora(15.05); guardas(m); await dentro(m); };
export const naRua = m => { m.hora(15.4); guardas(m); m.poeJogador(RUA.x, RUA.z, RUA.yaw); noTabuleiro(m); };
