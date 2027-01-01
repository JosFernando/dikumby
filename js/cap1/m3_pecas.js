// As coisas e os gestos de «Banco da Baía»: máscaras que se vestem, a farda da manutenção, a lanterna de testa, a chave, o embrulho das
// vizinhas, a folha onde se assina, o quadro da luz e o volante do cofre. Cada mão vai mesmo ao sítio. Tudo inventado.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { LOOKS, lookDe, temMalha } from '../people.js';
import { MODELOS, acerta, escreve, faz, le } from '../perfil/aspecto.js';
import { V, guiado, vaiPara } from './cenas.js';
import { lerp, smooth } from '../util.js';
const { sin, cos, PI, min, max, sqrt } = Math;
const A = V(), B = V(), C = V(), P = V(), D = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), Y = V();
export const F = V(), E = V();
export const eixos = y => { F.set(sin(y), 0, cos(y)); E.set(cos(y), 0, -sin(y)); };
const PRETO = col('#1b1e22'), FERRO = col('#8b9196'), malha = (g, f, mat) => { const b = new GB(); f(b); const o = new THREE.Mesh(b.build(), mat || g.M.prop); o.castShadow = true; return o; };

// ---------- As máscaras do Carnaval ----------
// Uma casca à frente da cara, com olhos, sobrancelhas, faces, nariz e boca. O centro é o meio da cara (ROSTO, no osso da cabeça)
const ROSTO = V(0, 0.072, 0.046), RX = 0.087, RY = 0.114, RZ = 0.08, face = (x, y) => RZ * sqrt(max(0.05, 1 - (x / RX) ** 2 - (y / RY) ** 2));
export const mascara = (g, c, c2) => malha(g, b => {
  b.sphere(0, 0, 0, RX, RY, RZ, col(c), null, 20, 14); const p = (x, y, rx, ry, rz, k) => b.sphere(x, y, face(x, y) - rz * 0.35, rx, ry, rz, k, null, 10, 7);
  for (const s of [-1, 1]) { p(s * 0.034, 0.024, 0.0195, 0.0125, 0.008, PRETO); p(s * 0.034, 0.024, 0.006, 0.006, 0.0105, col('#f5efe2')); p(s * 0.036, 0.052, 0.024, 0.0055, 0.0075, col(c2)); p(s * 0.05, -0.022, 0.015, 0.014, 0.0075, col(c2)); b.box(s * 0.086 - 0.004, 0.0, -0.05, s * 0.086 + 0.004, 0.012, 0.012, PRETO); }
  p(0, -0.004, 0.0125, 0.026, 0.02, shade(c, 0.86)); p(0, -0.056, 0.032, 0.0095, 0.0085, col(c2)); p(0, -0.055, 0.024, 0.003, 0.0115, PRETO); p(0, 0.084, 0.013, 0.013, 0.007, col(c2));
});
export const CARAS = [['#e8e0cc', '#b3261a'], ['#23272c', '#f0b429']];
const naCabeca = (o, b) => { b.bones[4].add(o); o.position.copy(ROSTO); o.quaternion.identity(); o.scale.setScalar(1); };
// Já posta, em quem quer que seja (a pessoa pode ainda não ter o corpo montado)
export const mascarado = (m, e, o) => { const b = e.b || e._b; if (b && b.bones?.[4]) naCabeca(o, b); else m.junto(m.espera(() => { const c = e.b || e._b; if (e.gone) return true; if (!c?.bones?.[4]) return false; naCabeca(o, c); return true; })); m.noFim(() => o.removeFromParent()); return o; };
// Põe-se à vista: a mão direita vai atrás buscá-la, a esquerda junta-se e as duas ajeitam-na na cara. passo(b, dt) depois da pose; T segundos
export class Veste {
  constructor(g, o, ate = 0) { this.g = g; this.o = o; this.t = -ate; this.p0 = V(); }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, o = this.o; if (t < 0) return; eixos(b.root.rotation.y); b.root.updateMatrixWorld(true); const k = b.bones[4], w = smooth(0, 0.3, t) * (1 - smooth(1.62, 1.95, t)), u = smooth(0.52, 1.12, t); A.copy(ROSTO).applyMatrix4(k.matrixWorld); k.getWorldQuaternion(QA);
    B.copy(b.root.position).addScaledVector(E, -0.23).addScaledVector(F, -0.1); B.y += 0.98; if (t < 0.5) C.copy(B); else { C.lerpVectors(B, A, u).addScaledVector(F, 0.16 * sin(PI * u)); } if (t > 0.36 && !this.posta) { if (!o.parent) { this.g.scene.add(o); this.g.audio.ruido?.('o_pano', 0.4); } o.position.copy(C); QB.setFromAxisAngle(CIMA, b.root.rotation.y); o.quaternion.copy(QB).slerp(QA, u); o.scale.setScalar(1); if (u >= 1) { this.posta = 1; naCabeca(o, b); this.g.audio.ruido?.('o_fecho', 0.25); } }
    b.bones[4].rotateX(0.14 * smooth(0.6, 1, t) * (1 - smooth(1.2, 1.7, t))); const L = t < 0.44 ? 0 : 1; mao(b, 'D', D.copy(C).addScaledVector(E, -0.082 * smooth(0.3, 0.6, t)).addScaledVector(F, 0.012), w, P.copy(E).addScaledVector(F, -0.35), Y.set(0, 1, 0).addScaledVector(F, 0.1), 0.45, true); if (L) mao(b, 'E', D.copy(C).addScaledVector(E, 0.082).addScaledVector(F, 0.012), w * smooth(0.44, 0.8, t), P.copy(E).negate().addScaledVector(F, -0.35), Y.set(0, 1, 0).addScaledVector(F, 0.1), 0.45, true);
    if (t > 1.95) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}

// ---------- A farda da manutenção ----------
// O corpo, a cara e o cabelo são os de quem a veste; muda a roupa, as botas e o boné
const roupa = a0 => { const f = a0.corpo === 1, b = le(faz({ corpo: f ? 'f' : 'm', chapeu: 'bone', cima: 'macaco', cimaC: 'azul', cimaD: 'branco sal', baixoC: 'azul', pes: 'obra', pesC: 'caramelo', pesD: 'café' })), a = { ...a0 }; for (const k in b) if (/^(cima|baixo|pes|chapeu)/.test(k)) a[k] = b[k]; a.mochila = 0; return acerta(a); };
export const fardaDele = () => { const L = LOOKS.dede, a = L?.a ? roupa({ ...L.a, ...(L.v?.[0] || {}) }) : null; if (!a) return 'dede'; const l = 'farda' + escreve(a); LOOKS[l] ||= { a, t: [[null, null]], perto: 1 }; return l; };
const fardaMinha = n => { const t = n.m.perfil?.av, a = roupa(t ? le(t) : { ...le(MODELOS[0][2]), cabelo: le(faz({ corpo: 'f', cabelo: 'afro' })).cabelo }), av = escreve(a); return { av, look: lookDe(av) }; };
export const encomendaFardas = m => { temMalha(fardaMinha(m.n).look, 12); temMalha(fardaDele(), 12); };
// Veste quem joga. No fim da missão volta a roupa de sempre
export async function veste(m) { const p = m.p, { look, av } = fardaMinha(m.n); let t = 0; await m.espera(dt => temMalha(look, 12) || (t += dt || 0) > 7); if (p.traje === av) return; const peso = m.peso; p.vestir(0, look); p.traje = av; if (peso?.como === 'costas') m.leva(peso.m, 'costas'); if (!m.fardado) { m.fardado = 1; m.noFim(() => { if (p.traje) { p.traje = null; m.n.m.perfil?.poeCorpo?.(); } }); } }

// ---------- Coisas ----------
export const FERRAMENTA = g => { const c = '#b3261a'; g.box(-0.22, 0, -0.1, 0.22, 0.17, 0.1, col(c), null, true); g.box(-0.225, 0.17, -0.105, 0.225, 0.19, 0.105, shade(c, 0.6)); g.box(-0.2, 0.19, -0.08, 0.2, 0.215, 0.08, col(c)); for (const x of [-0.13, 0.13]) { g.box(x - 0.02, 0.13, 0.1, x + 0.02, 0.2, 0.112, FERRO); g.box(x - 0.012, 0.215, -0.012, x + 0.012, 0.29, 0.012, FERRO); } g.tube([[-0.14, 0.29, 0], [0.14, 0.29, 0]], 0.013, 7, PRETO); };
// A mala do berbequim deitada: o fundo, e à parte a tampa, que abre para trás
export const malaAberta = g => { const c = '#e0a63a', d = shade(c, 0.35), o = malha(g, b => { b.box(-0.24, 0, -0.15, 0.24, 0.012, 0.15, col(c), null, true); for (const s of [-1, 1]) { b.box(s * 0.234 - 0.006, 0, -0.15, s * 0.234 + 0.006, 0.105, 0.15, col(c)); b.box(-0.24, 0, s * 0.144 - 0.006, 0.24, 0.105, s * 0.144 + 0.006, col(c)); } b.box(-0.228, 0.012, -0.138, 0.228, 0.03, 0.138, d); }), t = malha(g, b => { b.box(-0.24, 0, 0, 0.24, 0.095, 0.3, col(c), null, true); b.box(-0.243, 0.0, 0.0, 0.243, 0.012, 0.303, PRETO); for (const x of [-0.13, 0.13]) b.box(x - 0.025, -0.03, 0.3, x + 0.025, 0.03, 0.312, FERRO); }); t.position.set(0, 0.105, -0.15); o.add(t); o.tampa = t; o.abre = k => { t.rotation.x = -1.9 * k; }; return o; };
export const chave = g => malha(g, b => { const c = col('#d6a62c'); b.m = new THREE.Matrix4().makeRotationX(PI / 2); b.lathe(0, 0, [[0.011, -0.003], [0.02, -0.003], [0.02, 0.003], [0.011, 0.003], [0.011, -0.003]], 14, c, [0, 0.3, 0, 0]); b.m = null; b.tube([[0, 0.018, 0], [0, 0.066, 0]], 0.0034, 6, c); b.box(-0.001, 0.05, -0.002, 0.014, 0.056, 0.002, c); b.box(-0.001, 0.059, -0.002, 0.011, 0.065, 0.002, c); b.box(-0.016, -0.05, -0.002, 0.016, -0.018, 0.002, col('#a3202a')); });
// O kumbu das vizinhas, atado num pano de samakaka
export const embrulho = g => malha(g, b => { const v = '#a3202a', a = col('#e6b422'); b.sphere(0, 0.1, 0, 0.145, 0.1, 0.125, col(v), null, 18, 12); for (let i = 0; i < 10; i++) { const t = i / 10 * 2 * PI, x = sin(t), z = cos(t); b.sphere(x * 0.137, 0.1, z * 0.118, 0.017, 0.022, 0.017, i % 2 ? a : PRETO, null, 6, 5); b.sphere(x * 0.108, 0.16, z * 0.093, 0.012, 0.012, 0.012, i % 2 ? PRETO : a, null, 6, 5); } b.sphere(0, 0.206, 0, 0.034, 0.026, 0.034, col(v), null, 10, 7); for (const s of [-1, 1]) b.tube([[0, 0.206, 0], [s * 0.05, 0.25, 0.012], [s * 0.1, 0.235, 0.024]], [0.02, 0.026, 0.006], 7, s > 0 ? col(v) : a); });
// Lanterna de testa: a caixinha e a luz que se vê acesa
export const testa = g => { const o = malha(g, b => { b.box(-0.026, -0.018, -0.02, 0.026, 0.018, 0.014, PRETO, null, true); b.box(-0.088, -0.009, -0.075, 0.088, 0.009, -0.012, col('#d98a2b')); }), l = malha(g, b => b.sphere(0, 0, 0.012, 0.015, 0.013, 0.008, [1, 0.93, 0.72], null, 8, 6), g.M.neon); o.add(l); o.luz = l; o.position.set(0, 0.15, 0.115); return o; };
// O quadro da luz, com a alavanca à parte. Olha para +z
export const quadro = g => { const o = malha(g, b => { b.box(-0.26, -0.36, -0.1, 0.26, 0.36, 0, col('#7d868c'), null, true); b.box(-0.23, -0.33, 0, 0.23, 0.33, 0.012, col('#9aa3a8')); b.box(-0.05, -0.17, 0.012, 0.05, 0.17, 0.03, PRETO); for (let i = 0; i < 4; i++) b.box(0.1, 0.16 - i * 0.09, 0.012, 0.19, 0.21 - i * 0.09, 0.026, col(i % 2 ? '#2f7f86' : '#23272c')); b.box(-0.2, 0.2, 0.012, -0.09, 0.29, 0.018, col('#f0b429')); }), t = malha(g, b => { b.box(-0.016, 0, 0, 0.016, 0.034, 0.12, FERRO); b.box(-0.055, -0.004, 0.12, 0.055, 0.038, 0.158, col('#c8391f')); }); t.position.set(0, 0, 0.026); o.add(t); o.alavanca = t; t.rotation.x = -0.85; return o; };

// ---------- A folha das visitas ----------
// A assinatura é um rabisco com o nome de guerra por baixo; desenha-se à medida que a caneta anda. u: 0…1
const BANCO = { t: 'BANCO DA BAÍA · VISITAS', L: [['Entrega de papel', '08h10'], ['Limpeza dos vidros', '08h35'], ['Correio', '09h20'], ['', '10h05']] };
export function folha(m, x, y, z, yaw, nome, casa = BANCO) {
  const c = document.createElement('canvas'), W = c.width = 420, H = c.height = 560, k = c.getContext('2d'), pts = []; const X0 = 58, X1 = 232, Y = 372; for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * PI * 2 * 6.5; pts.push([lerp(X0, X1, u) - sin(a) * 9 * (1 - u * 0.3), Y - 13 - cos(a) * (15 + 9 * sin(u * 9)) * (1 - u * 0.55) + u * 6]); } for (let i = 0; i <= 14; i++) pts.push([X1 - i / 14 * 160, Y + 22 + sin(i * 0.5) * 3]);
  let feito = -1; const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const pinta = u => {
    const n = Math.round(u * (pts.length - 1)); if (n === feito || !k?.fillRect) return; feito = n; k.fillStyle = '#f6f2e6'; k.fillRect(0, 0, W, H); k.fillStyle = '#0e4256'; k.fillRect(0, 0, W, 74); k.fillStyle = '#f6f2e6'; k.font = '700 34px "Saira Condensed","Arial Narrow",sans-serif'; k.textAlign = 'left'; k.fillText(casa.t, 26, 49, W - 52); k.strokeStyle = '#a9b4b8'; k.lineWidth = 2; k.fillStyle = '#39434a'; k.font = '500 27px "Saira Condensed","Arial Narrow",sans-serif';
    for (let i = 0; i < 6; i++) { const q = 144 + i * 76; k.beginPath(); k.moveTo(26, q + 14); k.lineTo(W - 26, q + 14); k.stroke(); } for (const [i, [a, h]] of casa.L.entries()) { if (a) k.fillText(a, 34, 144 + i * 76); k.fillText(h, 318, 144 + i * 76); }
    k.strokeStyle = '#1f3fa0'; k.lineWidth = 4; k.lineCap = k.lineJoin = 'round'; k.beginPath(); pts.slice(0, n + 1).forEach(([a, b], i) => i ? k.lineTo(a, b) : k.moveTo(a, b)); k.stroke(); if (u >= 1) { k.fillStyle = '#1f3fa0'; k.font = 'italic 600 26px "Saira Condensed","Arial Narrow",sans-serif'; k.fillText(nome, 96, Y + 58); } T.needsUpdate = true;
  }; pinta(0); const M = m.g.M.quadro(T), o = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), M); o.quaternion.setFromAxisAngle(CIMA, yaw + PI).multiply(QA.setFromAxisAngle(A.set(1, 0, 0), -PI / 2)); o.position.set(x, y, z); m.g.scene.add(o); m.noFim(() => { o.removeFromParent(); o.geometry.dispose(); T.dispose(); M.dispose(); });
  // Onde a ponta da caneta anda, no mundo
  return { o, pinta, em: (u, v) => { const i = min(pts.length - 1, u * (pts.length - 1)), a = pts[i | 0], b = pts[min(pts.length - 1, (i | 0) + 1)], f = i % 1; v.set((lerp(a[0], b[0], f) / W - 0.5) * 0.24, (0.5 - lerp(a[1], b[1], f) / H) * 0.32, 0.002); return o.localToWorld(v); } };
}
export const CANETA = g => { g.tube([[0, 0.0, 0], [0, 0.014, 0]], [0.0012, 0.0036], 6, FERRO); g.tube([[0, 0.014, 0], [0, 0.135, 0]], 0.0042, 7, col('#1f3fa0')); g.box(0.003, 0.09, -0.001, 0.0065, 0.13, 0.001, FERRO); };
// De pé, à secretária: a esquerda segura a folha e a direita escreve
export async function assina(m, L, fl, pe, yaw, cam) {
  const g = m.g, cn = m.coisa(CANETA, 0, 0, 0); cn.visible = false; await guiado(m, async G => {
    await vaiPara(m, G, pe, yaw, 1.5, 4); L.ve(cam[0], cam[1], 36, { ate: cam[2], seg: 5, dura: 0.7 }); let t = 0, som = 0; const T = 4.6; G.apos = (b, dt) => {
      t += dt; eixos(yaw); const w = smooth(0, 0.6, t) * (1 - smooth(T - 0.5, T, t)), u = smooth(0, 1, (t - 0.9) / 2.9); inclina(b, 0.3 * w); fl.pinta(u); fl.em(u, A); A.y += 0.03 * (1 - smooth(0.6, 0.9, t)) + 0.07 * smooth(T - 0.9, T - 0.5, t); cn.visible = t > 0.35 && t < T - 0.3; B.copy(CIMA).multiplyScalar(0.8).addScaledVector(F, -0.42).addScaledVector(E, -0.34).normalize(); cn.position.copy(A); cn.quaternion.setFromUnitVectors(CIMA, B); if (u > 0.01 && u < 1 && (som -= dt) < 0) { som = 0.3; g.audio.ruido?.('o_papel', 0.14); }
      mao(b, 'D', C.copy(A).addScaledVector(B, 0.07).addScaledVector(E, -0.012), w, P.copy(E).addScaledVector(BAIXO, 0.8), D.copy(F).addScaledVector(E, 0.45).addScaledVector(BAIXO, 0.35), 0.35, true); mao(b, 'E', C.copy(fl.o.position).addScaledVector(E, 0.12).addScaledVector(F, -0.05).addScaledVector(CIMA, 0.012), w, P.copy(BAIXO), D.copy(F).addScaledVector(E, -0.35), 0.5, true);
    }; await m.espera(() => t > T); m.tiraCoisa(cn);
  }); L.solta();
}

// ---------- Mostrar uma coisa ----------
// Quem joga levanta-a à altura do peito e olha para ela; a câmara vê-lhe a cara e as mãos. duas: segura-a pelos lados
export async function mostra(m, L, o, { duas = 0, seg = 1.7, fica = 0, de, fala, alt = 1.3, fov = 34, lado = 1 } = {}) {
  const g = m.g, p = m.p; await guiado(m, async G => {
    G.yaw = p.yaw; const y = p.yaw; eixos(y); const c0 = V(p.pos.x, p.pos.y + 1.52, p.pos.z).addScaledVector(F, 1.3).addScaledVector(E, 0.62 * lado), ol = V(p.pos.x, p.pos.y + 1.36, p.pos.z).addScaledVector(F, 0.24); L.ve(q => q.copy(c0), q => q.copy(ol), fov, { dura: 0.5, livre: true }); let t = 0, larga = 1e9; const T = seg + 0.9, p0 = de ? de.clone() : null; g.scene.add(o); o.visible = true;
    G.apos = (b, dt) => { t += dt; eixos(y); const f = smooth(larga, larga + 0.32, t), w = smooth(0, 0.4, t) * (1 - f), u = smooth(0.25, 0.85, t); C.set(p.pos.x, p.pos.y + alt, p.pos.z).addScaledVector(F, duas ? 0.36 : 0.33).addScaledVector(E, duas ? 0 : -0.06); if (p0) C.lerpVectors(p0, C, u); else C.y -= 0.25 * (1 - u); C.y -= 0.3 * f; o.position.copy(C); o.rotation.set(0, y + (duas ? 0 : 0.35 * sin(t * 2.4)), 0); b.bones[4].rotateX(0.2 * u * w); if (duas) for (const s of [1, -1]) mao(b, s > 0 ? 'E' : 'D', A.copy(C).addScaledVector(E, s * 0.125).setY(C.y + 0.055), w, P.copy(E).multiplyScalar(-s).addScaledVector(CIMA, 0.7), D.copy(F).addScaledVector(E, -s * 0.15), 0.6, true); else mao(b, 'D', A.copy(C).addScaledVector(CIMA, -0.03), w, P.copy(E).addScaledVector(F, 0.3), D.copy(CIMA).addScaledVector(F, 0.25), 0.25, true); };
    if (fala) await m.fala(...fala); await m.espera(() => t > T); if (!fica) { larga = t; await m.espera(() => t > larga + 0.32); } g.scene.attach(o);
  }); L.solta();
}

// ---------- O volante do cofre ----------
// Três puxões com as duas mãos: descem agarradas, largam, voltam acima
export async function volante(m, s) {
  const g = m.g, b0 = s.banco, c = s.mundo(1.5, 1.15, -4.93), pe = s.mundo(1.5, 0, -4.4); await guiado(m, async G => {
    await vaiPara(m, G, pe, PI, 1.8, 3); let t = 0, som = -1; const V1 = 0.78, T = V1 * 3; G.apos = (b, dt) => { t += dt; const i = Math.floor(t / V1), u = t / V1 - i, puxa = smooth(0, 0.62, u), volta = smooth(0.62, 1, u), a = lerp(0.75, -0.75, puxa) + 1.5 * volta, ar = sin(PI * volta) * 0.07, w = smooth(0, 0.25, t) * (1 - smooth(T - 0.15, T + 0.1, t)); if (u < 0.62 && t < T) b0.roda -= dt * 2.7; if (i !== som && t < T) { som = i; g.audio.ruido?.('o_metal', 0.4); } inclina(b, 0.12 * sin(PI * puxa) * w); for (const l of [1, -1]) { const q = a * 1 + (l > 0 ? PI : 0); /* de frente para a porta a esquerda de quem roda é −x */ A.set(c.x + cos(q) * (0.4 + ar), c.y + sin(q) * (0.4 + ar), c.z + ar); mao(b, l > 0 ? 'E' : 'D', A, w, P.set(0, 0, -1), D.set(cos(q) * 0.7, 0.75 + sin(q) * 0.3, 0.1), 0.92, true); } };
    await m.espera(() => t > T);
  });
}

// ---------- A alavanca da luz ----------
export async function alavanca(m, o, pe, yaw) {
  const g = m.g; await guiado(m, async G => {
    await vaiPara(m, G, pe, yaw, 1.8, 3); let t = 0, ja = 0; const T = 1.7; G.apos = (b, dt) => { t += dt; eixos(yaw); const w = smooth(0, 0.45, t) * (1 - smooth(T - 0.4, T, t)), u = smooth(0.6, 0.95, t); o.alavanca.rotation.x = lerp(-0.85, 0.85, u); o.updateMatrixWorld(true); A.set(0, 0.03, 0.14); o.alavanca.localToWorld(A); inclina(b, 0.12 * w + 0.1 * u * w); mao(b, 'D', A.addScaledVector(F, -0.02), w, P.copy(F).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(CIMA, 0.4), 0.3, true); if (u > 0.9 && !ja) { ja = 1; const q = o.position; g.fx.sparks({ x: q.x, y: q.y - 0.1, z: q.z }, 14, { x: -F.x, z: -F.z }); g.audio.golpe?.('chapa', 0.5, q.x, q.y, q.z); o.aoBaixar?.(); } };
    await m.espera(() => t > T);
  });
}
// Agacha-se um instante e volta, com a mão direita no ponto a (a tampa da mala, a pistola no chão)
export const agacha = (b, w, a, t) => { noCorpo(b, POSE.mexe, w, t, 0.3); eixos(b.root.rotation.y); mao(b, 'D', a, w, BAIXO, D.copy(F).addScaledVector(BAIXO, 0.3), 0.4, true); };
// A cortina de samakaka, com L metros, e a roupa que se atira para cima dela
export const CORTINA = L => g => { for (const x of [0, L]) g.tube([[x, 0, 0], [x, 2.02, 0]], 0.018, 7, col('#5b6066')); g.tube([[-0.04, 2.0, 0], [L + 0.04, 2.0, 0]], 0.013, 7, col('#8b9196')); const N = 26, C = ['#a3202a', '#a3202a', '#e6b422', '#1b1e22', '#e6b422']; for (let i = 0; i < N; i++) { const x = 0.03 + i * (L - 0.06) / N, w = (L - 0.06) / N, z = (i % 2) * 0.03 - 0.015; for (const [y0, y1, c] of [[0.44, 0.52, '#1b1e22'], [0.52, 0.62, '#e6b422'], [0.62, 1.02, '#a3202a'], [1.02, 1.12, C[(i >> 1) % 5]], [1.12, 1.82, '#a3202a'], [1.82, 1.985, '#e6b422']]) g.box(x, y0, z - 0.008, x + w + 0.002, y1, z + 0.008, shade(c, i % 2 ? 1 : 0.84), null, true); } };
export const ROUPA = c => g => { for (let i = 0; i < 5; i++) g.box(-0.2 + i * 0.08, -0.36 - (i % 2) * 0.03, -0.062 - (i % 2) * 0.008, -0.118 + i * 0.08, 0.018, -0.03, shade(c, 0.9 + (i % 2) * 0.14), null, true); g.box(-0.2, 0.012, -0.064, 0.2, 0.028, 0.05, col(c)); for (let i = 0; i < 5; i++) g.box(-0.2 + i * 0.08, -0.2 - (i % 2) * 0.03, 0.03, -0.118 + i * 0.08, 0.018, 0.05, shade(c, 0.8 + (i % 2) * 0.1), null, true); };
// Tira-se a farda: volta a roupa de cada um
/* O carro da fuga é só um: o que ficou de outra tentativa, ou da missão anterior, dá o lugar ao novo */
export function soUm(m, v) { const { g, p } = m; for (const w of [...g.vehicles]) if (w.fuga && w !== v) { if (p.car === w) p.exit(); w.remove(); } if (v) v.fuga = true; }
export function despe(m) { const p = m.p; if (!p.traje) return; p.traje = null; m.n.m.perfil?.poeCorpo?.(); }
