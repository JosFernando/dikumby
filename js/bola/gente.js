// Quem está em campo e à volta dele: camisolas, bonecos, redes, bancada e as frases de quem relata. As contas do jogo são de motor.js.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { lookDe, temMalha } from '../people.js';
import { MODELOS, acerta, escreve, faz, le } from '../perfil/aspecto.js';
import { Peao } from '../gente/peao.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { clamp, damp, rng, smooth, wrapAngle } from '../util.js';
const { sin, cos, hypot, abs, min, max, acos, PI, random, floor, round } = Math, SAL = 'branco sal', t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
export const pick = L => L[(random() * L.length) | 0];

// ---------- Equipas ----------
// hab, vel, garra, reac: ver motor.js. cor: a da chapa no placar. A de quem joga chama-se conforme a banda
export const EQUIPAS = {
  minha: { nome: 'Amigos da Banda', sigla: 'NÓS', cor: '#d9531e', cima: SAL, risca: 'telha', padrao: 'faixa', baixo: 'telha', hab: 0.56, vel: 5.6, garra: 0.55, reac: 0.25 },
  elevador: { nome: 'Elevador FC', sigla: 'ELE', cor: '#5f93c4', cima: 'azul-céu', risca: SAL, padrao: 'faixa', baixo: 'azul', hab: 0.46 },
  vento: { nome: 'Vento do Zango', sigla: 'VEN', cor: '#4d8a3c', cima: 'verde', risca: 'amarelo-banana', padrao: 'argolas', baixo: 'verde', hab: 0.5 },
  caranguejos: { nome: 'Caranguejos da Ilha', sigla: 'CAR', cor: '#c8321f', cima: 'vermelho', risca: SAL, padrao: 'faixa', baixo: 'vermelho', hab: 0.44 },
  comboio: { nome: 'Comboio de Viana', sigla: 'COM', cor: '#2c5fa8', cima: 'azul', risca: 'amarelo-banana', padrao: 'faixa', baixo: 'azul', hab: 0.56 },
  furia: { nome: 'Fúria do Beco', sigla: 'FÚR', cor: '#a3231c', cima: 'vermelho', risca: 'preto', padrao: 'riscas em pé', baixo: 'preto', hab: 0.52 },
  mabangas: { nome: 'Mabangas FC', sigla: 'MAB', cor: '#e8c34a', cima: 'amarelo-banana', risca: 'verde', padrao: 'faixa', baixo: 'verde', hab: 0.6 },
  poeira: { nome: 'Unidos da Poeira', sigla: 'UNI', cor: '#5b3f8a', cima: 'roxo', risca: SAL, padrao: 'riscas em pé', baixo: 'roxo', hab: 0.68 },
};
const CORPOS = [{ corpo: 'm', altura: 6, largura: 3, forca: 6, rosto: 1, cabelo: 'degrade' }, { corpo: 'm', altura: 5, largura: 4, forca: 6, rosto: 3, cabelo: 'curta' }, { corpo: 'm', altura: 7, largura: 3, forca: 5, rosto: 4, cabelo: 'twists' }, { corpo: 'f', altura: 6, largura: 3, forca: 6, rosto: 2, cabelo: 'nago' }, { corpo: 'm', altura: 5, largura: 5, forca: 7, rosto: 5, cabelo: 'careca', barba: 5 }, { corpo: 'm', altura: 4, largura: 3, forca: 5, rosto: 0, cabelo: 'dreadsc' }, { corpo: 'f', altura: 5, largura: 3, forca: 5, rosto: 4, cabelo: 'coque' }], PELE = [3, 1, 4, 2, 0, 5, 3];
const NOSSOS = ['Lukeny', 'Toneca', 'Chico Banana', 'Pirilampo', 'Makiesse', 'Sapalo', 'Relógio', 'Meia-Lua'], DELES = ['Tandala', 'Catorze', 'Sem-Meias', 'Pé de Chumbo', 'Foguinho', 'Matreco', 'Vassoura', 'Dezoito', 'Biqueirada', 'Canela'], BALIZA = ['Muralha', 'Mãozinhas', 'Cola-Tudo', 'Portão'];
// O aspecto de cada um. As malhas repetem-se de equipa para equipa: só muda a tinta
export function camisola(E, k, t) { const c = CORPOS[(k + t * 3) % 7], g = k === 0; return lookDe(faz({ ...c, pele: PELE[(k * 3 + t) % 7], cima: g ? 'capuz' : 'clube', cimaP: g ? 'liso' : E.padrao, cimaC: g ? (t ? 'azeitona' : 'petróleo') : E.cima, cimaD: g ? 'grafite' : E.risca, baixo: g ? 'treinob' : 'desporto', baixoC: g ? 'grafite' : E.baixo, pes: 'corrida', pesC: ['preto', SAL, 'vermelho', 'azul'][(k + t) % 4], pesD: SAL })); }
export const arbitro = () => lookDe(faz({ corpo: 'm', altura: 5, largura: 4, rosto: 2, pele: 2, cabelo: 'rapado', cabeloC: 'grisalho', cima: 'polo', cimaC: 'preto', cimaD: 'preto', baixo: 'desporto', baixoC: 'preto', pes: 'corrida', pesC: 'preto' }));
export function nomes(n) { const M = (L, q) => [...L].sort(() => random() - 0.5).slice(0, q), B = M(BALIZA, 2); return [[B[0], ...M(NOSSOS, n - 1)], [B[1], ...M(DELES, n - 1)]]; }
// Quem joga, com a camisola da equipa por cima da cara e do corpo que já tem
export function minhaCamisola(n, E) { const t = n.m.perfil?.av, a = { ...(t ? le(t) : le(MODELOS[0][2])) }, b = le(faz({ corpo: a.corpo === 1 ? 'f' : 'm', cima: 'clube', cimaP: E.padrao, cimaC: E.cima, cimaD: E.risca, baixo: 'desporto', baixoC: E.baixo, pes: 'corrida', pesC: SAL, pesD: E.cima })); for (const q in b) if (/^(cima|baixo|pes|chapeu)/.test(q)) a[q] = b[q]; a.mochila = 0; const av = escreve(acerta(a)), look = lookDe(av); temMalha(look, 12); return { av, look }; }

// ---------- Um boneco ----------
// Mostra o que o motor diz de p: por onde anda, para onde se atira, quando bate na bola
export class Boneco {
  constructor(g, p, look, escala = 1, bola) { this.g = g; this.p = p; this.bola = bola; this.tt = 0; const e = this.e = new Peao(g.peds, look, 0, escala, new THREE.Vector3()); e.meu = e.fixo = e.semChapeu = e.naoOlha = true; e.ex = e.ez = 0; e.st = 'idle'; this.ct = this.ht = 0; this.mg = null; this.ap = (b, dt) => this.apos(b, dt); }
  // Um pontapé sem parar de correr: a perna direita vai atrás e segue
  chuta(f = 1) { this.ct = this.cd = 0.34; this.cf = f; if (this.p.sp < 2.4 && f > 0.9) { const b = this.e._b; if (b) { b.toca('chuto', { vel: 1.7 }); this.ct = 0; } } }
  cabeceia() { this.ht = 0.5; }
  // Um toque na bola a correr, com a perna que já vai à frente
  toca(f) { const b = this.e._b; if (!b) return; this.tt = 0.26; this.tf = f; this.tl = b.bones[14].rotation.x < b.bones[11].rotation.x ? 14 : 11; }
  // d: { lado, alto, t } do motor; vx: a velocidade com que o motor o leva
  atira(d) { const p = this.p, l = d.lado, hx = l ? clamp(abs(p.mx ?? 1.4) - abs(p.vx) * d.t, 0.3, 1.75) : 0, hy = clamp(d.alto, 0.15, 2.2), q = this.mg = { u: 0, t: max(0.12, d.t), l: l * (cos(p.yaw) > 0 ? 1 : -1), pose: POSE.mergulho }; if (l) { q.alto = 0.1 + hy * 0.12; q.ang = acos(clamp((hy - q.alto) / 1.9, 0.1, 0.95)); q.px = clamp(hx - 1.9 * sin(q.ang), -0.95, 0.5); } else { q.ang = q.px = 0; q.pose = hy > 0.95 ? POSE.mergulho : POSE.bloqueia; q.alto = hy > 0.95 ? max(0, hy - 1.95) + 0.14 : 0; } }
  apos(b, dt) {
    const r = b.root, q = this.mg, p = this.p; if (!q && this.ct <= 0 && !this.e.pk) olhaBola(this, b, this.e.pos, this.e.yaw, this.bola); if (this.tt > 0) toque(b, 1 - this.tt / 0.26, this.tf, this.tl); if (p.bal > 0 && !q) { /* foi na finta: o corpo ainda vai para o lado errado */ const w = min(1, p.bal * 2.5); b.bones[1].rotation.z += 0.2 * w * (p.i % 2 ? 1 : -1); b.bones[1].rotation.x += 0.16 * w; b.bones[5].rotation.z += 0.5 * w; b.bones[8].rotation.z -= 0.5 * w; } if (q) { const k = this.mk, s = sin(this.e.yaw), c = cos(this.e.yaw), x = q.l * q.px * k; r.rotation.z = -q.l * q.ang * k; r.position.x += x * c; r.position.z -= x * s; r.position.y += q.alto * (q.l ? k : sin(clamp(q.u / 0.62, 0, 1) * PI)); if (k > 0.02) noCorpo(b, q.pose, k, this.g.time, 0.3); }
    if (this.ct > 0) balanco(b, 1 - this.ct / this.cd, this.cf); if (this.ht > 0) { const u = 1 - this.ht / 0.5; r.position.y += 0.42 * sin(u * PI); b.bones[4].rotation.x += 0.55 * sin(u * 2 * PI) * (u < 0.5 ? -1 : -0.9); b.bones[2].rotation.x += 0.2 * sin(u * 2 * PI) * -1; }
  }
  // k: a pose que o jogo pede; já: sem esperar que ela entre devagar
  pose(k, ja) { const e = this.e; if (e.pq !== k) { if (k) e.gesto(k, 99); else e.larga(); if (ja && k) { e.pk = k; e.pw = max(e.pw, 0.45); } } if (k) e.pt = 9; }
  passa(dt) { const e = this.e, q = this.mg; if (this.ct > 0) this.ct -= dt; if (this.ht > 0) this.ht -= dt; if (this.tt > 0) this.tt -= dt; if (q) { q.u += dt; this.mk = smooth(0, q.t, q.u) * (1 - smooth(1.2, 1.75, q.u)); if (q.u > 1.8) { this.mg = null; if (e._b) e._b.root.rotation.z = 0; } } const quer = e._b ? this.ap : null; if (e.aposPose !== quer) e.aposPose = quer; }
  // Onde estão as mãos (para a bola que lá vai)
  maos(o) { const b = this.e._b; if (!b) return false; b.bones[7].getWorldPosition(t1); b.bones[10].getWorldPosition(t2); o.addVectors(t1, t2).multiplyScalar(0.5); return true; }
  tira() { const e = this.e; e.aposPose = null; if (e._b) { e._b.root.rotation.z = 0; this.g.peds.desencarna(e); } }
}
// Quem joga não tira os olhos da bola: a cabeça vira-se para ela, até onde o pescoço deixa
export function olhaBola(o, b, pos, yaw, bola) { const q = bola?.(); if (!q) return; const dx = q.x - pos.x, dz = q.z - pos.z, d = hypot(dx, dz), a = d < 0.3 ? 0 : wrapAngle(Math.atan2(dx, dz) - yaw), y = abs(a) > 2.2 ? 0 : clamp(a, -1.15, 1.15), x = clamp((1.5 - (q.y - pos.y)) / max(1.2, d), -0.35, 0.55); o.cy = (o.cy || 0) + (y - (o.cy || 0)) * 0.16; o.cx = (o.cx || 0) + (x - (o.cx || 0)) * 0.16; b.bones[3].rotation.y += o.cy * 0.4; b.bones[4].rotation.y += o.cy * 0.55; b.bones[4].rotation.x += o.cx * 0.5; }
// O toque de quem leva a bola: a coxa sobe um pouco mais e o pé estica
export function toque(b, u, f, i) { const w = sin(clamp(u, 0, 1) * PI) * (0.35 + f * 0.65); b.bones[i].rotation.x -= 0.3 * w; b.bones[i + 1].rotation.x -= 0.22 * w * (b.bones[i + 1].rotation.x > 0.3 ? 1 : 0); }
// A perna que bate. u de 0 a 1: até um terço vai para trás, depois passa pela bola e sobe
export function balanco(b, u, f) { const w = sin(clamp(u, 0, 1) * PI) ** 0.5, tr = u < 0.33, k = tr ? sin(u / 0.33 * PI / 2) : sin((u - 0.33) / 0.67 * PI), c = b.bones[14].rotation, j = b.bones[15].rotation, m = (a, x) => a + (x - a) * w; c.x = m(c.x, tr ? 0.55 * k * f : -1.0 * k * f); j.x = m(j.x, tr ? 1.1 * k : 0.12); b.bones[2].rotation.x += (tr ? -0.05 : 0.16 * k * f) * w; b.bones[5].rotation.x += (tr ? -0.5 : 0.35) * k * f * w; }

// ---------- As redes ----------
export function redes(q, sitio, r = 1) {
  const P = [], L = (a, b) => P.push(...a, ...b), pq = q.L < 21, X = pq ? 2.55 : 3.62, Y = pq ? 2.14 : 2.4, F = pq ? 1.2 : 1.6, N = pq ? 14 : 20, M = 7, em = (x, y, z, s) => { const p = sitio(x, s * (q.L + z)); return [p.x, q.y + y, p.z]; };
  for (const s of [-1, 1]) { const C = [[Y, 0], [Y - 0.12, F * 0.47], [Y - 0.75, F * 0.81], [0.02, F]]; /* o perfil de lado: por cima, a cair, e atrás */ const pf = u => { const w = u * 3, i = min(2, floor(w)), k = w - i; return [C[i][0] + (C[i + 1][0] - C[i][0]) * k, C[i][1] + (C[i + 1][1] - C[i][1]) * k]; }; for (let i = 0; i <= N; i++) { const x = -X + 2 * X * i / N; for (let k = 0; k < 9; k++) { const a = pf(k / 9), b = pf((k + 1) / 9); L(em(x, a[0], a[1], s), em(x, b[0], b[1], s)); } } for (let k = 1; k <= 12; k++) { const a = pf(k / 12); L(em(-X, a[0], a[1], s), em(X, a[0], a[1], s)); }
    for (const l of [-X, X]) { for (let i = 1; i < M; i++) { const y = Y * i / M; let z = F; for (let k = 0; k <= 30; k++) { const a = pf(k / 30); if (a[0] <= y) { z = a[1]; break; } } L(em(l, y, 0, s), em(l, y, z, s)); } for (let i = 1; i < 5; i++) { const z = F * i / 5; let y = 0; for (let k = 0; k <= 30; k++) { const a = pf(k / 30); if (a[1] >= z) { y = a[0]; break; } } L(em(l, 0.02, z, s), em(l, y, z, s)); } } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(G, new THREE.LineBasicMaterial({ color: '#f4f4ee', transparent: true, opacity: 0.5, depthWrite: false })); m.frustumCulled = true;
  /* onde a bola bate, os fios vão atrás dela, baloiçam e voltam ao sítio */ const at = G.attributes.position, A = at.array, B = Float32Array.from(P); let T = null; m.bate = (x, y, z, s, f) => { const V = []; for (let i = 0; i < B.length; i += 3) { const d2 = (B[i] - x) ** 2 + (B[i + 1] - y) ** 2 + ((B[i + 2] - z) * 0.7) ** 2; if (d2 < 7) V.push(i, Math.exp(-d2 / 1.7)); } T = { V, s: s * r, f, t: 0 }; };
  m.passa = dt => { if (!T) return; const { V, s, f } = T, t = T.t += dt, k = t > 3 ? 0 : (1 - Math.exp(-t / 0.05)) * Math.exp(-1.5 * t) * (0.7 + 0.3 * cos(t * 9)) * f; for (let j = 0; j < V.length; j += 2) { const i = V[j], w = V[j + 1] * k; A[i + 1] = B[i + 1] - w * 0.12 * (B[i + 1] - q.y); A[i + 2] = B[i + 2] + s * w * 0.75; } at.needsUpdate = true; if (!k) T = null; }; return m;
}

// ---------- Quem vê ----------
// Bancadas com público: gente sentada, muito simples, em quatro malhas que se levantam cada uma a seu tempo. Os degraus são os que js/pecas.js desenhou
const CORES = ['#c8281c', '#1b1b1d', '#e6b32a', '#f2efe6', '#d9531e', '#2c5fa8', '#4d8a3c', '#8a1f24', '#e59a94', '#5f93c4', '#f2efe6', '#c8281c'], PELES = ['#39231b', '#533426', '#6f4934', '#462b20'];
export function bancada(g, q, quantos) {
  const R = rng(4411), B = Array.from({ length: 4 }, () => new GB()), S = []; /* cada lugar: onde, a que altura fica o assento, e para onde se olha */
  for (const A of g.city.assentos || []) { if (hypot(A.x - q.x, A.z - q.z) > 42) continue; if (A.oval) { for (let k = 0; k < A.n; k++) { const u = (k + 0.55) / A.n, a = A.a0 + (A.a1 - A.a0) * u, b = A.b0 + (A.b1 - A.b0) * u, y = A.y + A.h0 + (A.h1 - A.h0) * k / A.n + 0.42, n = floor(PI * (a + b) / 0.72); for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, x = cos(t) * a, z = sin(t) * b, l = hypot(x, z); if (A.vaos.some(([v, w]) => t > v - 0.02 && t < w + 0.02 || t + 2 * PI > v - 0.02 && t + 2 * PI < w + 0.02)) continue; S.push([A.x + x, y, A.z + z, -x / l, -z / l, (k / A.n) ** 0.8]); } } continue; }
    for (let k = 0; k < A.n; k++) { const e = (k + 0.42) * A.p, c = A.nx ? A.z0 : A.x0, d = A.nx ? A.z1 : A.x1, y = A.y + (k + 1) * A.passo; for (let w = c + 0.5; w < d - 0.4; w += 0.72) S.push(A.nx ? [A.nx > 0 ? A.x0 + e : A.x1 - e, y, w, -A.nx, 0] : [w, y, A.nz > 0 ? A.z0 + e : A.z1 - e, 0, -A.nz]); } }
  if (!S.length) return null; /* quem está do lado que a câmara vê enche primeiro; e juntam-se em grupos, como em qualquer bancada */ const P = S.map(([x, , z, , , a = 0]) => (x > q.x + (a ? 14 : 0) ? 1 : a ? 0.07 : 0.22) * (1.02 - a) ** 1.3 * (1 - 0.6 * smooth(0.7, 1.25, abs(z - q.z) / q.L)) * (0.55 + 0.45 * sin(x * 0.31 + z * 0.43) * sin(z * 0.17 - x * 0.23))), soma = P.reduce((a, b) => a + b, 0);
  for (let i = 0; i < S.length; i++) { const [bx, y, bz, ux, uz] = S[i]; if (R() > P[i] * quantos / soma) continue; const X = bx + R.range(-0.07, 0.07), Z = bz + R.range(-0.07, 0.07), d = B[(R() * 4) | 0], c = col(CORES[(R() * CORES.length) | 0]), p = col(PELES[(R() * 4) | 0]), h = R.range(-0.06, 0.05); d.box(X - 0.19, y, Z - 0.19, X + 0.19, y + 0.58 + h, Z + 0.19, c, null); d.box(X + ux * 0.28 - 0.17, y - 0.08, Z + uz * 0.28 - 0.17, X + ux * 0.28 + 0.17, y + 0.1, Z + uz * 0.28 + 0.17, [0.06, 0.07, 0.1], null); d.sphere(X, y + 0.78 + h, Z, 0.115, 0.14, 0.115, p, null, 6, 5); }
  const O = new THREE.Group(); for (const d of B) { const m = new THREE.Mesh(d.build(), g.M.prop); m.matrixAutoUpdate = true; O.add(m); } g.scene.add(O); let fim = 0, k = 0; return { festa(s, f = 1) { fim = g.time + s; k = f; }, update() { const r = fim - g.time; O.children.forEach((m, i) => { const y = r > 0 ? abs(sin(g.time * 7.5 + i * 1.3)) * 0.3 * k * min(1, r) : 0; m.position.y = y; }); }, tira() { O.removeFromParent(); for (const m of O.children) m.geometry.dispose(); } };
}
// À volta de um campo aberto: duas filas de pé, do lado contrário à câmara
export function malta(g, q, sitio, lado, n) { const L = [], R = rng(77), N = max(1, floor(q.L * 1.5 / 1.25)), J = []; for (let f = 0; f < 2; f++) for (let i = 0; i < N; i++) J.push([lado * (q.B + 2.5 + f * 1.15 + R() * 0.3), (i - (N - 1) / 2) * 1.25 + (f ? 0.6 : 0) + R() * 0.35]); J.sort(() => R() - 0.5); for (const [x, z] of J) { if (L.length >= n) break; if (abs(z) < 2.2) continue; const p = sitio(x, z), a = g.city.acha(p.x, p.z, 0.3, 0.7, 0.05); if (!a) continue; const m = sitio(0, z * 0.7); L.push([a.x, a.y, a.z, Math.atan2(m.x - a.x, m.z - a.z) + R.range(-0.2, 0.2)]); } if (!L.length) return null; const m = sitio(lado * (q.B + 3), 0); return g.n.m.gente.mult.grupo({ id: 'futebol:malta', x: m.x, z: m.z, raio: q.L * 0.8, lugares: L, pose: 'olha', lados: 2 }); }

// ---------- O relato ----------
export const RELATO = 'Tchipa Microfone', DIZ = {
  comeca: ['Rola a bola! Boa tarde a quem está em casa!', 'Já se joga! E o campo está composto!', 'Começou! Quem não veio, perde!'],
  nosso: ['{q} não perdoa! Que golo!', 'É golo! É de {q}! É da banda!', '{q}! Lá dentro! A rede ainda abana!', 'Goooolo! {q} mandou um cartão de visita!'],
  meu: ['Golo teu! A banda inteira a gritar o teu nome!', 'Que golo! Isso treina-se onde, wi?', 'Lá dentro! Ninguém te segura!', 'Golo! Tragam uma gasosa a quem marcou!'],
  passe: ['Com um passe teu, a papinha feita!', 'Metade desse golo é teu!'],
  deles: ['Golo de {q}. Cabeça para cima, malta!', '{q} marcou. Ainda há muito jogo!', 'Aiué, sofremos. Bola ao meio!'],
  proprio: ['Na própria baliza! Acontece aos melhores!'],
  defesa: ['Que mãos! Que mãos!', '{q} voou! Tirou o golo!', 'Defendeu {q}! Parecia impossível!'],
  ferro: ['Ao ferro! Ai, o meu coração!', 'A baliza ainda está a tremer!'], fora: ['Essa foi parar ao Mussulo!', 'Passou perto. Não conta, mas assustou!'],
  penalti: ['Penálti! Silêncio no campo!'], amarelo: ['Amarelo para {q}. Foi feio!'], ultimo: ['Estamos nos últimos minutos! Tudo para a frente!'],
};
// Uma linha de cada vez, e nunca seguidas: k 2 fala sempre, 1 só se ninguém falou há pouco
export class Relato { constructor(g) { this.g = g; this.t = -99; this.u = {}; } diz(q, quem = '', k = 1) { const g = this.g, L = DIZ[q]; if (g.time - this.t < (k > 1 ? 2.2 : 11)) return; this.t = g.time; const i = this.u[q] = ((this.u[q] ?? (random() * L.length) | 0) + 1) % L.length; g.hud.diz(RELATO, L[i].replaceAll('{q}', quem), k > 1 ? 3 : 2.3); } }
