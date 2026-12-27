// Os cartazes da rua vistos de perto. O atlas (T.boards) traz todos os anúncios juntos, por isso cada um é pequeno: num cartaz de nove metros são 512
// pontos de largo, e metade no telemóvel, e ao pé dele as letras desfazem-se. Aos dois ou três mais próximos de quem joga põe-se por cima uma folha
// com o anúncio desenhado à parte, maior. A folha que está há mais tempo sem servir dá o lugar a outra. Os que aparecem pequenos mostram outro desenho,
// só com o nome (LONGE, em anuncios.js): ler-se de longe é para isso que um cartaz serve.
import * as THREE from 'three';
import { doAtlas, pintaAnuncio } from './anuncios.js';
import { soNaPlaca } from './ficheiros.js';
import { TEL } from './versao.js';

const LUGARES = TEL ? 2 : 3, GUARDA = TEL ? 4 : 6, AFASTA = 0.02, PONTOS = 184, _f = new THREE.Vector3();
export class Cartazes {
  constructor(g) {
    this.g = g; this.t = 1; this.folhas = new Map(); this.L = g.city.quadros.map(({ a, b, d, n, uv }) => ({ nome: doAtlas(uv[0][0], uv[0][1]), P: [a, b, null, d], n, w: Math.hypot(b[0] - a[0], b[2] - a[2]), x: (b[0] + d[0]) / 2, y: (b[1] + d[1]) / 2, z: (b[2] + d[2]) / 2 })).filter(q => q.nome);
    this.S = Array.from({ length: LUGARES }, () => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); G.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(G, g.city.M.board); m.visible = m.matrixAutoUpdate = false; m.receiveShadow = true; g.scene.add(m); return { m, q: null }; });
  }
  // A folha de um anúncio: desenha-se uma por passagem, no máximo, para não se dar por isso
  folha(nome) { let f = this.folhas.get(nome); if (!f && !this.fez) { this.fez = true; const t = soNaPlaca(new THREE.CanvasTexture(pintaAnuncio(nome, 2))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; f = { t, mat: this.g.city.M.cartaz(t, true) }; this.folhas.set(nome, f); } if (f) f.v = performance.now(); return f; }
  poe(s, q, f) {
    const p = s.m.geometry.attributes.position, n = s.m.geometry.attributes.normal, [a, b, , d] = q.P, C = [b[0] + d[0] - a[0], b[1] + d[1] - a[1], b[2] + d[2] - a[2]]; [a, b, C, d].forEach((v, i) => { p.setXYZ(i, v[0] + q.n[0] * AFASTA, v[1], v[2] + q.n[2] * AFASTA); n.setXYZ(i, ...q.n); }); p.needsUpdate = n.needsUpdate = true; s.m.geometry.computeBoundingSphere(); s.m.material = f.mat; s.m.visible = true; s.q = q;
  }
  passa(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.25; const c = this.g.camera, p = c.position, P = [], F = this.g.ph * (TEL ? 0.68 : 0.5) / Math.tan(c.fov * Math.PI / 360); /* no telefone, com o ecrã ao pé dos olhos, lê-se com menos pontos */ this.g.city.M.uFc.value = F; c.getWorldDirection(_f);
    /* px: com quantos pontos de largura aparece no ecrã */ for (const q of this.L) { const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z, f = x * q.n[0] + z * q.n[2]; if (f <= 0 || x * _f.x + y * _f.y + z * _f.z > 4) continue; q.px = q.w * f / Math.max(x * x + y * y + z * z, 1) * F; if (q.px > PONTOS) P.push(q); }
    P.sort((a, b) => b.px - a.px); P.length = Math.min(P.length, LUGARES); this.fez = false; for (const s of this.S) if (s.q && !P.includes(s.q)) { s.q = null; s.m.visible = false; }
    for (const q of P) { const f = this.folha(q.nome); if (!f || this.S.some(s => s.q === q)) continue; const s = this.S.find(s => !s.q); if (s) this.poe(s, q, f); }
    if (this.folhas.size > GUARDA) { const [nome, f] = [...this.folhas].filter(([n]) => !this.S.some(s => s.q?.nome === n)).sort((a, b) => a[1].v - b[1].v)[0] || []; if (nome) { this.folhas.delete(nome); f.t.dispose(); f.mat.dispose(); } }
  }
}
