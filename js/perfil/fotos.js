// Fotografias pequenas de pessoas: amostras do estúdio, peças do guarda-roupa e retrato do cartão.
// Um manequim só, fora da cidade, com a luz das salas (três focos): os programas da placa são os mesmos do jogo.
// Faz-se uma por fotograma e a leitura é assíncrona, para o ecrã nunca parar.
import * as THREE from 'three';
import { Body, lookDe } from '../people.js';
import { U } from '../materials.js';
import { juntasDe } from './monta.js';
import { monta } from './malha.js';
import { temFino, temPerto } from './pecas.js';
import { tinta, uniformes } from './tinta.js';
import { escreve } from './aspecto.js';

const Y = 4200, FOV = 24, TG = Math.tan(FOV * Math.PI / 360), V = (x, y, z) => new THREE.Vector3(x, y, z);
// Meio número (16 bits) para número: tabela feita da primeira vez
let MEIO = null; const tabela = () => { if (MEIO) return MEIO; MEIO = new Float32Array(65536); for (let h = 0; h < 65536; h++) { const e = h >> 10 & 31, m = h & 1023, s = h & 32768 ? -1 : 1; MEIO[h] = e === 31 ? 65504 * s : e ? s * 2 ** (e - 15) * (1 + m / 1024) : s * m * 2 ** -24; } return MEIO; };
// A mesma curva de cor do jogo (ver post.js)
const g8 = new Uint8ClampedArray(4097); for (let i = 0; i < 4097; i++) g8[i] = 255 * (i / 4096) ** (1 / 2.2) + 0.5;
const curva = v => { const a = v * (v + 0.0245786) - 0.000090537, b = v * (0.983729 * v + 0.432951) + 0.238081; return a / b; };
// Onde a câmara olha: [altura do centro, altura do que se vê, volta, inclinação, largura/altura, desvio lateral]
const J_ = { cab: 4, maoL: 7, peL: 13, anca: 0, peito: 2 };
export const PLANOS = {
  corpo: (J, t) => [t * 0.505, t * 1.13, 0.3, 0.02], retrato: J => [J[4][1] + 0.03, 0.66, 0.28, 0.03], rosto: J => [J[4][1] + 0.088, 0.33, 0.12, 0], cabelo: J => [J[4][1] + 0.075, 0.56, 0.62, 0.05], lenco: J => [J[4][1] + 0.1, 0.5, 0.75, 0.06],
  cima: J => [(J[2][1] + J[0][1]) / 2 + 0.12, 0.98, 0.32, 0.03], cimaL: J => [J[0][1] - 0.02, 1.55, 0.32, 0.03], baixo: J => [J[0][1] * 0.53, 1.16, 0.34, 0.03], pes: J => [0.1, 0.5, 0.72, 0.3], brincos: J => [J[4][1] + 0.05, 0.27, 1.05, 0.02], colar: J => [J[3][1] - 0.03, 0.46, 0.12, 0.05],
  pulso: J => [J[7][1] - 0.01, 0.3, 0.75, 0.05, J[7][0]], mochila: J => [J[2][1] - 0.02, 1.0, 2.55, 0.1], chapeu: J => [J[4][1] + 0.11, 0.5, 0.55, 0.05], meio: J => [J[0][1] + 0.12, 1.0, 0.5, 0.05],
};
export class Fotos {
  constructor(g, lado = 144) {
    this.g = g; this.lado = lado; this.fila = []; this.pend = 0; this.memo = new Map(); this.rts = new Map(); this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40); this.cena = new THREE.Scene(); this.cena.matrixWorldAutoUpdate = false; this.geo = null; this.b = null; this.bk = ''; this.t = 0;
  }
  // Corpo do manequim: só muda quando mudam as medidas
  boneco(a) {
    const k = [a.corpo, a.altura, a.largura, a.forca].join(); if (this.b && this.bk === k) return this.b; if (this.b) { this.solta(); this.b.dispose(); }
    const g = this.g, b = this.b = new Body(g, lookDe(escreve(a)), 1, 0); this.bk = k; g.scene.remove(b.root); b.root.position.set(0, Y, 0); this.mat ||= tinta(a); b.root.remove(b.meshes[1]); b.mesh.material = this.mat; b.mesh.frustumCulled = false; b.mesh.castShadow = false; b.mesh.visible = true;
    const p = { speed: 0 }, t = g.time; g.time = 0.4; for (let i = 0; i < 3; i++) b.pose(0.05, p); g.time = t; b.mesh.visible = true; for (const [i, z] of [[5, 0.1], [8, -0.1]]) b.bones[i].rotation.z += z; b.bones[4].rotation.set(0, 0, 0); b.root.updateMatrixWorld(true); b.skel.update(); this.J = juntasDe(a); return b;
  }
  solta() { this.geo?.dispose(); this.geo = null; }
  // Pede uma fotografia: a = campos do aspecto, plano = nome em PLANOS, ecra = <canvas>. Quem já foi feita aparece logo
  pede(a, plano, ecra, { lod = 1, lado = this.lado, vez = 0, pronto } = {}) {
    const k = plano + lado + '.' + lod + escreve(a); ecra._foto = k; const m = this.memo.get(k); if (m) { this.memo.delete(k); this.memo.set(k, m); this.pinta(ecra, m); pronto?.(); return; }
    const j = this.fila.find(f => f.k === k); if (j) { j.ecras.push(ecra); return; } this.fila.push({ k, a: { ...a }, plano, lod, lado, vez, ecras: [ecra], pronto }); this.fila.sort((x, y) => x.vez - y.vez);
  }
  esquece() { this.fila.length = 0; }
  pinta(c, d) { if (c.width !== d.width) c.width = c.height = d.width; c.getContext('2d').putImageData(d, 0, 0); c.classList.add('feita'); }
  // Uma por fotograma
  passo() { if (this.pend > 2 || !temPerto()) return false; /* as fotografias querem as peças de perto */ let f; do { f = this.fila.shift(); if (!f) return false; f.ecras = f.ecras.filter(e => e._foto === f.k); } while (!f.ecras.length); try { this.tira(f); } catch (e) { console.error('fotos', e); } return true; }
  luz(s) {
    const e = 2 / 2; U.uDentro.value = 1; U.uEx.value = 1; U.uSala.value.setRGB(0.3 * e, 0.29 * e, 0.3 * e); const L = [[1.5, 1.25, 2.1, 1.0, 0.9, 0.76, 2.1], [-1.9, 0.5, 1.4, 0.5, 0.62, 0.78, 0.85], [0.9, 1.3, -1.9, 1.0, 0.86, 0.66, 1.9], [-1.3, 1.1, -1.7, 0.5, 0.66, 0.85, 1.0]];
    for (let i = 0; i < 6; i++) { const f = L[i], P = U.uFocoP.value[i], C = U.uFocoC.value[i]; if (!f) { P.set(0, 0, 0, 0); continue; } const c = Math.cos(s.volta), n = Math.sin(s.volta), k = Math.max(0.8, s.h * 0.75); P.set(s.x + (f[0] * c + f[2] * n) * k, s.y + f[1] * k, s.z + (-f[0] * n + f[2] * c) * k, 9 * k); C.set(f[3], f[4], f[5]).multiplyScalar(f[6] * (1 + 0.36 * k * k)); }
  }
  tira(f) {
    const { g } = this, r = g.renderer, b = this.boneco(f.a), J = this.J, S = this.cena; const geo = monta(f.a, f.lod || temFino() ? f.lod : 1); /* sem as peças finas em casa, serve o nível a seguir */ this.solta(); this.geo = b.mesh.geometry = geo; const u = this.mat.userData.u, nu = uniformes(f.a); for (const k in nu) u[k].value = nu[k].value;
    const t = J[4][1] + 0.235, p = PLANOS[f.plano](J, t), h = p[1], volta = p[2], c = this.cam, d = h / 2 / TG + 0.12, x = p[4] || 0; c.position.set(x + Math.sin(volta) * Math.cos(p[3]) * d, Y + p[0] + Math.sin(p[3]) * d, Math.cos(volta) * Math.cos(p[3]) * d); c.lookAt(x, Y + p[0], 0); c.updateMatrixWorld(true);
    let rt = this.rts.get(f.lado); if (!rt) { rt = new THREE.WebGLRenderTarget(f.lado, f.lado, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: false }); this.rts.set(f.lado, rt); }
    // As mesmas luzes do jogo (o programa da placa depende de quantas há), mas só o manequim
    S.children.length = 0; S.children.push(g.sky.light, g.head, b.root); S.environment = g.scene.environment; S.environmentIntensity = 0.6; const U0 = { d: U.uDentro.value, e: U.uEx.value, s: U.uSala.value.clone(), P: U.uFocoP.value.map(v => v.clone()), C: U.uFocoC.value.map(v => v.clone()), n: U.uNight.value }, sh = r.shadowMap, au = sh.autoUpdate, nu_ = sh.needsUpdate, hi = g.head.intensity, li = g.sky.light.intensity;
    this.luz({ x, y: Y + p[0], z: 0, h, volta }); U.uNight.value = 0; sh.autoUpdate = false; sh.needsUpdate = false; g.head.intensity = 0; const rt0 = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(S, c); r.setRenderTarget(rt0); r.setClearColor(cc, ca);
    U.uDentro.value = U0.d; U.uEx.value = U0.e; U.uSala.value.copy(U0.s); U0.P.forEach((v, i) => U.uFocoP.value[i].copy(v)); U0.C.forEach((v, i) => U.uFocoC.value[i].copy(v)); U.uNight.value = U0.n; sh.autoUpdate = au; sh.needsUpdate = nu_; g.head.intensity = hi; g.sky.light.intensity = li; S.children.length = 0;
    const n = f.lado, buf = new Uint16Array(n * n * 4); this.pend++; r.readRenderTargetPixelsAsync(rt, 0, 0, n, n, buf).then(() => { this.pend--; const d = this.revela(buf, n); this.memo.set(f.k, d); if (this.memo.size > 170) this.memo.delete(this.memo.keys().next().value); for (const e of f.ecras) if (e._foto === f.k) this.pinta(e, d); f.pronto?.(d); }, () => { this.pend--; });
  }
  revela(b, n) {
    const o = new ImageData(n, n), D = o.data, M = tabela(), meio = h => M[h]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = ((n - 1 - y) * n + x) * 4, q = (y * n + x) * 4, a = Math.min(1, meio(b[i + 3])); if (a < 0.004) continue; const k = 2.05 / a, R = meio(b[i]) * k, G = meio(b[i + 1]) * k, B = meio(b[i + 2]) * k; const r = curva(0.59719 * R + 0.35458 * G + 0.04823 * B), g = curva(0.076 * R + 0.90834 * G + 0.01566 * B), l = curva(0.0284 * R + 0.13383 * G + 0.83777 * B); const c = [1.60475 * r - 0.53108 * g - 0.07367 * l, -0.10208 * r + 1.10813 * g - 0.00605 * l, -0.00327 * r - 0.07276 * g + 1.07602 * l]; for (let e = 0; e < 3; e++) D[q + e] = g8[Math.max(0, Math.min(4096, c[e] * 4096 | 0))]; D[q + 3] = a * 255 + 0.5; } return o;
  }
  // Larga o que só serve enquanto o estúdio está aberto
  fecha() { this.fila.length = 0; this.solta(); if (this.b) { this.b.dispose(); this.b = null; this.bk = ''; } this.mat?.dispose(); this.mat = null; for (const r of this.rts.values()) r.dispose(); this.rts.clear(); }
}
