// O que as partes de «A casa e o casamento» partilham: com quem é, as duas casas que se visitam, a sala sem os móveis que ainda hão-de vir, e como se põe
// quem anda connosco à porta, dentro de casa ou no carro. A pessoa é a da missão anterior (m3_gente.js). Toda a gente é adulta.
import { ALTO } from '../interior.js';
import { G as FG } from '../physics.js';
import { LISTA, MICH } from '../mod/casas.js';
import * as T from '../gente/amores_gente.js';
import { Planos, V, guiado, vaiPara } from '../cap1/cenas.js';
import { beira, em, naSala, paraRua, paraSala, passeia } from '../missoes/luz_ajuda.js';
import { casas, cena, som } from './m1_comum.js';
import { FOLHA_RUA, PORTA_L, Toca, VAO_RUA } from './m4_pecas.js';
import { A, G, amor, escolhe, poePar } from './m3_gente.js';
const { PI, max, min, sin, cos, abs, atan2, hypot } = Math, NORTE = PI, SUL = 0, OESTE = -PI / 2, LESTE = PI / 2;

// Três meses depois da camisa de samakaka: quem ficou no coração de quem joga. Só quem o perdeu pelo caminho é que volta a escolher
export async function comQuem(m) {
  if (m.d.par) { G(m); return amor(m); } const M = A(m), j = M.namoro, e = m.mod.esc.alguem, vale = id => id && (T.GENTE[id] || M.L.get(id));
  m.d.par = j ? j.id : vale(e) ? e : await escolhe(m); const a = amor(m); m.d.junto = a.fase >= 4 ? 1 : 0; if (a.fase < 3) { a.fase = 3; a.enc = max(2, a.enc); if (a.af < 66) A(m).sobe(a, 66 - a.af); } return a;
}

// ---------- As casas ----------
// Medidas da sala em metros, com a origem no meio do chão e a porta do lado +z. testes: o que se experimenta à mão antes de dizer que sim. pe: onde se
// põem os pés; c: onde vai a mão; via: por onde a outra pessoa lá vai ter, a partir do meio da sala
export const CASA = {
  prenda: {
    entra: [-2.4, 2.9], cam0: [[-3.95, 1.7, -1.15], [-2.6, 1.12, 1.9]], ag0: [-3.75, 0.55, 0.5], meio: [-1.9, 0.6], eu: [-2.9, 1.6], par: [-1.75, 1.65], ag: [-2.0, -0.05], cam: [[-3.75, 1.68, -1.15], [-2.35, 1.14, 1.3]], banca: { pe: [-3.68, -3.32], c: [-3.68, 0.912, -3.84], yaw: NORTE, cam: [[-2.35, 1.5, -2.85], [-3.72, 1.02, -3.7]] },
    agua: [-4.19, 1.112, -4.02], torneira: { pe: [-4.16, -3.36], yaw: NORTE, c: [-4.19, 1.15, -4.12], cam: [[-2.75, 1.58, -2.7], [-4.15, 1.04, -3.95]], via: [[-2.9, -1.3], [-2.75, -2.35]], olha: -2.4 }, janela: { pe: [-0.75, -3.68], yaw: NORTE, c: [-0.4, 1.3, -4.24], cam: [[-1.95, 1.72, -2.35], [-0.72, 1.5, -4.2]], via: [[-1.9, -1.3], [-0.5, -2.2], [0.1, -3.3]], olha: -2.5 },
    cama: { a: [3.0, -1.5], b: [3.0, -2.15], h: 0.53, yaw: SUL, cam: [[1.45, 1.55, 0.35], [2.95, 0.82, -2.1]], via: [[0.35, -0.95], [1.35, -0.95], [1.4, -1.8]], olha: 1.75 }, banho: { pe: [2.55, 3.28], yaw: SUL, c: [2.55, 0.8, 4.08], cam: [[3.8, 1.62, 1.55], [2.55, 0.86, 3.75]], via: [[0.35, 2.12], [1.5, 2.12], [1.6, 1.4]], olha: 0.5 },
  },
  kilamba: {
    entra: [-1.35, 4.2], cam0: [[-1.95, 1.7, -1.7], [-1.55, 1.15, 2.5]], ag0: [-2.5, 0.75, 0.3], meio: [-1.9, 0.4], eu: [-3.0, -0.4], par: [-1.85, -0.35], ag: [-2.1, -2.05], cam: [[-3.85, 1.68, -3.15], [-2.45, 1.14, -0.7]], banca: { pe: [-4.6, 4.62], c: [-4.6, 0.912, 5.13], yaw: SUL, cam: [[-5.95, 1.5, 4.15], [-4.56, 1.02, 5.0]] },
    agua: [-3.9, 1.112, 5.31], torneira: { pe: [-3.93, 4.65], yaw: SUL, c: [-3.9, 1.15, 5.41], cam: [[-5.3, 1.58, 3.9], [-3.95, 1.04, 5.25]], via: [[-1.35, 1.0], [-1.35, 3.05], [-2.6, 3.05], [-2.75, 2.35]], olha: -0.45 }, janela: { pe: [-4.4, -4.98], yaw: NORTE, c: [-4.0, 1.3, -5.54], cam: [[-5.9, 1.72, -3.5], [-4.3, 1.45, -5.5]], via: [[-3.1, -3.0], [-3.0, -4.5]], olha: -2.3 },
    cama: { a: [5.25, -2.8], b: [5.25, -3.45], h: 0.53, yaw: SUL, cam: [[3.7, 1.55, -0.95], [5.2, 0.82, -3.4]], via: [[0.2, 0.9], [4.85, 0.9], [4.85, -0.6], [6.2, -2.3]], olha: -2.4 }, banho: { pe: [0.55, 4.55], yaw: SUL, c: [0.55, 0.8, 5.36], cam: [[2.4, 1.62, 2.55], [0.6, 0.86, 5.0]], via: [[0.95, 0.9], [0.95, 2.4], [0.3, 2.45]], olha: 0.1 },
  },
};
export const NOMES = { prenda: 'do Prenda', kilamba: 'do Kilamba' }, outra = id => (id === 'prenda' ? 'kilamba' : 'prenda'), micheiro = id => MICH[LISTA[id].quem], casa = m => m.d.casa || m.d.vai || 'prenda', minha = (m, id) => casas(m).tem(id);
// A porta da rua: u para o lado, d para a frente
export const porta = (m, id, u = 0, d = 1.2) => { const F = casas(m).F[id], a = em(F, u, d); return { ...a, y: max(F.y, m.chao(a.x, a.z)) }; };
// Onde fica o carro: à beira da estrada mais perto da porta; no Prenda, no largo de terra à frente do bloco, a 60 metros da estrada. Guarda-se o lugar para mais ninguém lá estacionar
export function lugar(m, id) { const K = cena(m), L = K.lugares ||= {}; if (L[id]) return L[id]; const F = casas(m).F[id], b = id === 'prenda' ? { x: F.x - 3.5, z: F.z + 4.9, y: m.chao(F.x - 3.5, F.z + 4.9), yaw: LESTE } : beira(m, { x: F.x, z: F.z }, 1.1), E = m.g.traffic.estac; E?.reserva?.(b.x, b.z, true); m.noFim(() => E?.reserva?.(b.x, b.z, false)); return L[id] = b; }

// ---------- Lá dentro ----------
// Faltam na casa os móveis que se hão-de trazer à mão; os botões de quem lá mora também esperam. Tudo volta ao que era se a missão parar
const SEM = ['sofa', 'mesaCentro', 'mesaJantar', 'quadroArte', 'tapete'];
export function semMoveis(m, id) {
  const J = m.semM ||= new Set(), C = casas(m); if (J.has(id)) return; J.add(id); const s = C.sala(id), c = C.c[id]; c.obra = 2; c.sem = m.d.pronta ? ['mesaJantar'] : SEM; /* depois da mudança só falta a mesa, que é a que se montou (mesaPosta) */ if (s.montada && m.n.dentro !== s) s.desmonta();
  m.noFim(() => { const c = C.c[id]; delete c.obra; delete c.sem; s.fechada = false; if (m.n.dentro === s) { m.n.vista = null; const a = porta(m, id); paraRua(m, a, a.yaw); } if (s.montada) s.desmonta(); });
}
// Entra na casa com o ecrã escuro. Devolve a sala em metros dela: em(x, z), v(x, y, z), p(x, z), e a câmara L
export async function naCasa(m, id, P) {
  semMoveis(m, id); const K = cena(m), D = CASA[id], s = await paraSala(m, 'casa:' + id, porta(m, id), P || { x: D.entra[0], z: D.entra[1], yaw: NORTE }); s.fechada = true; if (K.H?.s === s) return K.H;
  const O = s.O, q = { s, y: ALTO, yaw: 0, p: (x, z) => [O.x + x, O.z + z], em: (x, z) => ({ x: O.x + x, y: ALTO, z: O.z + z }), v: (x, y, z) => V(O.x + x, ALTO + y, O.z + z), local: (X, Z) => [X - O.x, Z - O.z] }; return K.H = { s, q, D, id, L: new Planos(m, q) };
}
export const dentro = (m, id) => m.n.dentro?.id === 'casa:' + id;
// Quem vive connosco passa para dentro (ou para a rua, sem H)
export function parEm(m, H, x, z, yaw) { const K = cena(m); if (K.par && !K.par.gone) m.some(K.par); K.par = null; if (!H) return poePar(m, null, x, z, yaw); const a = H.q.em(x, z); return poePar(m, null, a.x, a.z, yaw, { y: ALTO, face: false, set: { sala: H.s.id } }); }
export const agenteEm = (m, H, x, z, yaw) => { const M = micheiro(H.id); return naSala(m, H.s, M.look, x, z, yaw, { nome: M.nome }); };
export const agenteRua = (m, id) => { const M = micheiro(id), a = porta(m, id, 1.25, 1.35), e = m.pessoa(M.look, a.x, a.z, casas(m).F[id].yaw, { nome: M.nome }); e.face = true; return e; };
// Anda atrás de quem joga de divisão em divisão, sempre pelas portas. para(t): t é um dos testes da casa, ou nada para voltar ao meio da sala
export function segueCasa(m, e, H) {
  const { q, D } = H, pt = L => L.map(([x, z]) => q.p(x, z)); let alvo = null, la = null, anda = false, vivo = true;
  m.junto((async () => { for (;;) { await m.espera(() => !vivo || e.gone || alvo !== la); if (!vivo || e.gone) return; const t = alvo, volta = la ? [...la.via].reverse().slice(1) : [], vai = t ? t.via : [D.par]; la = t; anda = true; await passeia(m, e, pt([...volta, D.meio, ...vai]), 1.55); anda = false; if (!e.gone) { if (t?.olha !== undefined) e.yaw = t.olha; else e.face = true; } } })());
  return { para(t) { e.face = false; alvo = t || null; }, chegou: (seg = 14) => { let t = 0; return m.espera(dt => (t += dt || 0) > seg || !anda && la === alvo); }, fim() { vivo = false; } };
}
// Quem joga chega-se a alguém, à distância de um braço, de frente
export const chega = (m, e, d = 0.95) => { const p = m.p.pos, a = atan2(p.x - e.pos.x, p.z - e.pos.z), l = hypot(p.x - e.pos.x, p.z - e.pos.z); e.face = false; e.yaw = a; return guiado(m, G => vaiPara(m, G, { x: e.pos.x + sin(a) * (abs(l - d) < 0.15 ? l : d), z: e.pos.z + cos(a) * (abs(l - d) < 0.15 ? l : d) }, a + PI, 1.3)); };
// Os dois de lado, a três quartos, seja qual for o canto da casa onde se encontraram: escolhe o lado que tem mais espaço
export function doisA(m, a, { d = 2.3, alto = 1.6, olha = 1.16, fov = 42, dura } = {}) {
  const p = m.p.pos, X = (p.x + a.pos.x) / 2, Z = (p.z + a.pos.z) / 2, y = p.y, w = atan2(a.pos.x - p.x, a.pos.z - p.z); let M = null; for (const s of [1, -1]) for (const q of [0, 0.5, -0.5, 0.9, -0.9]) { const r = w + s * PI / 2 + q, h = m.g.phys.cast(X, y + 1.45, Z, sin(r), 0, cos(r), d + 0.35, FG.RAY_CAM), k = h ? h.timeOfImpact - 0.3 : d, n = k - abs(q) * 0.5; if (!M || n > M.n + 0.02) M = { n, k: max(0.9, k), r }; }
  cena(m).L.ve(o => o.set(X + sin(M.r) * M.k, y + alto, Z + cos(M.r) * M.k), o => o.set(X, y + olha, Z), min(58, fov * d / M.k), { livre: true, dura });
}
// A carrinha pára com a traseira perto da porta, encostada ao lado certo da rua
export function lugarV(m, id) { const K = cena(m), N = K.lugaresV ||= {}; if (N[id]) return N[id]; const F = casas(m).F[id], L = lugar(m, id), w = L.yaw, x = F.x + sin(w) * 3.2, z = L.z + cos(w) * 3.2, E = m.g.traffic.estac; E?.reserva?.(x, z, true); m.noFim(() => E?.reserva?.(x, z, false)); return N[id] = { x, z, y: m.chao(x, z), yaw: w }; }
// A casa já é nossa quando se recomeça a meio da missão
export async function garante(m) { const C = casas(m), id = m.d.casa ||= C.tem(m.mod.esc.casa) && CASA[m.mod.esc.casa] ? m.mod.esc.casa : ['prenda', 'kilamba'].find(i => C.tem(i)) || 'prenda'; if (!C.tem(id)) await C.assina(id, 'renda', LISTA[id].renda, true); m.mod.esc.casa = id; if (!m.d.pronta) semMoveis(m, id); return id; }
// A porta da rua aberta para dentro (k: 0 fechada, 1 aberta). A da cidade é uma parede pintada: esta põe-se por cima e sai quando se fecha
export function portaRua(m, id) {
  const K = cena(m); if (K.porta?.id === id && K.porta.on) return K.porta; const F = casas(m).F[id], n = V(F.nx, 0, F.nz), t = V(F.nz, 0, -F.nx), c = { prenda: '#5b3a22', kilamba: '#2f4a5f' }[id], a = { prenda: '#cfc6b6', kilamba: '#e4e0d6' }[id], vao = m.coisa(VAO_RUA(a), F.px, F.y, F.pz, { yaw: F.yaw }), h = V(F.px, F.y, F.pz).addScaledVector(n, 0.18).addScaledVector(t, -PORTA_L / 2), fl = m.coisa(FOLHA_RUA(c), h.x, h.y, h.z, { yaw: F.yaw }), P = { id, on: true, k: 0, mao: V(F.px, F.y + 1.03, F.pz).addScaledVector(n, 0.26).addScaledVector(t, 0.59), pe: { x: F.px + n.x * 0.78 + t.x * 0.32, z: F.pz + n.z * 0.78 + t.z * 0.32 }, yaw: F.yaw + PI };
  vao.castShadow = fl.castShadow = false; P.poe = k => { P.k = k; fl.scale.x = max(0.09, cos(k * 1.5)); }; P.mexe = (k, seg = 1.1) => { const k0 = P.k; let u = 0; return m.espera(dt => { u += (dt || 0) / seg; const q = min(1, u); P.poe(k0 + (k - k0) * q * q * (3 - 2 * q)); return u >= 1; }); }; P.tira = () => { if (!P.on) return; P.on = false; m.tiraCoisa(vao); m.tiraCoisa(fl); K.porta = null; }; P.poe(0); return K.porta = P;
}
// Quem vem connosco abre a porta da rua e deixa-a escancarada
export async function elaAbre(m, id, e, depois) { const P = portaRua(m, id), F = casas(m).F[id], a = porta(m, id, 0.9, 0.35); await passeia(m, e, [[a.x, a.z], [P.pe.x, P.pe.z]], 1.7, P.yaw); e.chao = undefined; const o = new Toca(P.mao, { seg: 1.7, dobra: 0.12, abre: 0.25, ao: () => { som(m, 'o_fecho', 0.4, P.mao); m.g.audio.porta?.('madeiraAbre', F.px, F.y + 1, F.pz); m.junto(P.mexe(1)); } }); await gestoDe(m, e, o); if (depois) await passeia(m, e, [[a.x, a.z], depois], 1.6); return P; }
// Acabou a mudança: a casa passa a ter os móveis dela, e montam-se na próxima entrada. Chamar na rua, com o ecrã escuro
export function acabaCasa(m, id) { const C = casas(m), c = C.c[id], s = C.sala(id); for (const k of ['sofa', 'cozinha', 'deco']) c.niv[k] = max(1, c.niv[k] || 0); delete c.obra; delete c.sem; m.semM?.delete(id); m.d.pronta = 1; cena(m).H = null; s.fechada = false; if (s.montada && m.n.dentro !== s) s.desmonta(); m.g.save?.(); }
// Uma pessoa faz um gesto até ao fim (os de quarto_pecas.js e m4_pecas.js, com passo(b, dt))
export async function gestoDe(m, e, o, seg = 12) { const g = m.g; let u = g.time, t = 0; e.aposPose = b => { const d = min(0.1, max(0, g.time - u)); u = g.time; o.passo(b, d); }; await m.espera(dt => o.feito || e.gone || (t += dt || 0) > seg); if (!e.gone) e.aposPose = null; return o; }
export { ALTO, LISTA, LESTE, NORTE, OESTE, SUL };
