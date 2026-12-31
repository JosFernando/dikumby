// O caminho até ao que falta fazer. Três coisas que dizem o mesmo: um sinal no ecrã com a distância (na borda e com o bico para o lado certo
// quando o sítio fica fora da vista), setas no chão pela rua fora e uma coluna de luz no sítio, que se vê de longe.
// Há um só alvo de cada vez: o da missão, o que a pessoa marcou no mapa ou, sem nada disso, o passo seguinte do guia (js/mod/caminho.js).
// Laranja é o que falta fazer; azul é o que a pessoa marcou. As cores são as mesmas no chão, no ecrã e nos mapas.
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from './util.js';
import { U, SEA } from './materials.js';
import { COR } from './mapa2d.js';
import { Chao } from './acontece/sitio.js';
import { atalho } from './atalho.js';
import { tela } from './tela.js';
import { icone } from './icones.js';
const { hypot, abs, min, max, round, floor, ceil, atan2, sin, cos, tan, PI } = Math, $ = s => document.querySelector(s);
export const LARANJA = '#ff7417', corDe = tipo => (tipo === 'meu' ? COR.rota : LARANJA);
export const longe = d => (d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : d > 60 ? `${round(d / 10) * 10} m` : `${max(1, round(d))} m`);
const SAI = { i: 'sai', v: 'Sair' }, NADA = { i: '', v: '' };
const MAX = 26, PE = { passo: 3, larg: 0.6, alto: 1, de: 2.8, ate: 40 }, RODA = { passo: 9, larg: 1.2, alto: 2.9, de: 8, ate: 130 }; // compridas: vistas de trás, ao longe, encolhem muito

export class Rumo {
  constructor(g) {
    this.g = g; this.L = []; this.y = new Map(); this.bermas = new Map(); this.k = 0; this.lado = 1; this.v = new THREE.Vector3(); const e = this.e = document.createElement('div'); e.id = 'alvo'; e.hidden = true; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<i><svg viewBox="-20 -20 40 40"><path d="M0 19.500 8.300 9.200A12.400 12.400 0 1 0-8.300 9.200z"/><circle r="4.300"/></svg></i><em></em><b></b>'; this.eb = e.lastChild; this.ei = e.firstChild; this.eg = e.children[1]; $('#hud').prepend(e);
    this.luz = g.missions.makeMarker(LARANJA); this.luz.material.uniforms.k.value = 0.6; this.luz.renderOrder = 54; this.setas = this.fazSetas(); g.scene.add(this.setas);
  }
  // Um só desenho para todas as setas: quadrados deitados no chão, com a forma da seta e a crista de luz feitas no programa
  fazSetas() {
    const q = new THREE.BufferGeometry(), n = MAX * 4, uv = new Float32Array(n * 2), I = []; this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.fase = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX; i++) { uv.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const a = i * 4; I.push(a, a + 1, a + 2, a, a + 2, a + 3); } q.setAttribute('position', this.pos); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('fase', this.fase); q.setIndex(I); q.setDrawRange(0, 0); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.un = { c: { value: new THREE.Color(LARANJA) }, t: U.uTime, n: U.uNight, j: { value: new THREE.Vector3() }, f: { value: new THREE.Vector4(2, 4, 30, 40) }, a: { value: 1 } };
    const m = new THREE.Mesh(q, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: this.un,
      vertexShader: 'attribute float fase; varying vec2 u; varying float k,d; uniform vec3 j; void main(){ u=uv; k=fase; d=distance(position,j); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; varying float k,d; uniform vec3 c; uniform float t,n,a; uniform vec4 f;
        void main(){ float l=abs(u.x), q=abs(u.y+l*.92-.46), b=smoothstep(.5,.4,q)*smoothstep(1.,.93,l), e=smoothstep(.4,.36,q)*smoothstep(.93,.89,l), i=smoothstep(.31,.27,q)*smoothstep(.85,.81,l), w=fract(k*.13+t*.85), o=smoothstep(0.,.06,w)*smoothstep(.42,.06,w), v=smoothstep(f.x,f.y,d)*smoothstep(f.w,f.z,d);
          vec3 h=mix(vec3(.03,.012,.004),mix(vec3(.8),c*mix(.62,.5,n)*(1.+.7*o),i),e); gl_FragColor=vec4(h,mix(.55,1.,e)*b*v*a*(.86+.14*o)); }`,
    })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 53; m.visible = false; return m;
  }

  // ---------- Ligar e desligar ----------
  // Desligado, saem do ecrã as setas do chão, o sinal e a coluna de luz; o caminho continua desenhado nos mapas
  get on() { return this.g.opt?.setas !== false; }
  liga(on = !this.on) { const g = this.g, c = $('#o-setas'); g.opt.setas = on; if (c) c.checked = on; this.mudou(); g.guardaOpt(); g.n.m.lembretes?.viu('setas'); g.audio.ui?.(0); g.hud.hint(on ? 'Setas do caminho ligadas' : 'Setas escondidas: o caminho continua no mapa. <b>Ponto</b> volta a mostrá-las', 5, on ? 'Setas ligadas' : 'Setas escondidas. O caminho continua no mapa'); }
  mudou() { this.pinta(this.alvo()); }
  // Para as mensagens que mandam seguir o caminho
  frase(cor = 'azuis') { return this.on ? `segue as setas ${cor}` : 'o caminho está no mapa'; }

  // ---------- O que se procura agora ----------
  // { x, y, z, r, tipo }. Dentro de casa só contam as marcas que lá estão também
  alvo() {
    const g = this.g, m = g.missions.mark, F = g.focus, q = this.q ||= {}, poe = (x, y, z, r, tipo) => { q.x = x; q.y = y; q.z = z; q.r = r; q.tipo = tipo; return q; }; if (m.visible && abs(m.position.y - F.y) < 90) return poe(m.position.x, m.position.y, m.position.z, m.scale.x, 'missao');
    const G = g.goal, s = g.n.dentro; /* dentro de uma casa e com caminho marcado cá fora: mostra-se a porta */ if (s) { if (!G || G === g.goalGuia || g.player.guia || !s.saidaP || !s.O || hypot(G[0] - s.O.x, G[1] - s.O.z) < 16) return null; const w = s.mundo(s.saidaP[0], 0, s.saidaP[1]); return poe(w.x, w.y ?? F.y, w.z, 1, 'sai'); } if (!G || (G !== g.goalM && g.player.alheio)) return null; if (this.gx !== G[0] || this.gz !== G[1]) { this.gx = G[0]; this.gz = G[1]; this.gy = max(SEA, g.city.ground(G[0], G[1])); } return poe(G[0], this.gy, G[1], G === g.goalUser ? 3 : 2, G === g.goalUser ? 'meu' : G === g.goalM ? 'missao' : 'guia');
  }
  // Quem vai a conduzir (ou a pé) segue setas; num barco, no ar ou de passageiro chega o sinal
  get anda() { const p = this.g.player, v = p.car; return !this.g.n.dentro && !this.g.linha && !p.swim && !p.alheio && !(v && (v.boat || v.voa || v.leva)); }

  // ---------- O percurso ----------
  // Chamado sempre que o mapa refaz a rota (js/main.js gps). A pé vai pela berma do lado em que se está; de carro, pela faixa da direita. Cada
  // ponto guarda quanto falta para o fim, medido pelo meio da estrada: assim as setas não saem do sítio quando a rota se refaz
  refaz() {
    const g = this.g, R = g.route, q = this.alvo(), F = g.focus; this.L = []; if (!q || !this.anda || !(R?.length > 1)) return; const v = g.player.car, pe = !v, d = hypot(q.x - F.x, q.z - F.z); if (d < 3) return;
    const perto = pe && d < 62 ? this.direito(F.x, F.z, q.x, q.z, q) : !pe && d < 26 ? [[F.x, F.z], [q.x, q.z]] : null; if (perto) { this.L = this.mede(perto); g.route = perto; return; }
    const P = []; for (let i = 1; i < R.length - 1; i++) { const a = P[P.length - 1], b = R[i]; if (!a || hypot(a[0] - b[0], a[1] - b[1]) > 0.6) P.push(b); } if (P.length < 2) { this.L = this.mede([[F.x, F.z], ...P, [q.x, q.z]]); return; }
    // A pé: o lado da estrada em que já se está, para não andar a atravessar sem precisar
    let s = 1; if (pe) { const [a, b] = P, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, k = ((F.x - a[0]) * -(b[1] - a[1]) + (F.z - a[1]) * (b[0] - a[0])) / l; s = abs(k) > 1.5 ? Math.sign(k) : this.lado; this.lado = s; }
    const O = this.desvia(P, (e, t) => (!e ? 0 : pe ? s * this.berma(e, s * t) : g.traffic.roads.offset(e, 0))), fim = this.ponta(O[O.length - 1], q), ini = pe ? this.entrada(F, O) : { i: 0, L: [], t: 0 };
    // Quanto falta, do fim para o princípio
    const L = []; let c = 0, ant = null; const poe = (x, z, l) => { c += l; L.push([x, z, c]); ant = [x, z]; }; for (let i = fim.length - 1; i >= 0; i--) poe(fim[i][0], fim[i][1], ant ? hypot(ant[0] - fim[i][0], ant[1] - fim[i][1]) : 0); poe(O[O.length - 1][0], O[O.length - 1][1], hypot(ant[0] - O[O.length - 1][0], ant[1] - O[O.length - 1][1]));
    for (let i = P.length - 2; i >= ini.i; i--) poe(O[i][0], O[i][1], hypot(P[i][0] - P[i + 1][0], P[i][1] - P[i + 1][1])); for (let i = ini.L.length - 1; i >= 0; i--) poe(ini.L[i][0], ini.L[i][1], i === ini.L.length - 1 ? (1 - ini.t) * hypot(P[ini.i][0] - P[ini.i - 1][0], P[ini.i][1] - P[ini.i - 1][1]) : hypot(ini.L[i][0] - ant[0], ini.L[i][1] - ant[1])); this.L = L.reverse();
    // No mapa, o traço vai pelo meio da estrada e só nas pontas segue a volta que se dá a pé
    if (fim.length > 1 || ini.L.length > 1) g.route = [...(ini.L.length ? ini.L : [[F.x, F.z]]), ...P.slice(ini.i), ...fim];
  }
  mede(T) { let c = 0; const L = []; for (let i = T.length - 1; i >= 0; i--) { if (i < T.length - 1) c += hypot(T[i][0] - T[i + 1][0], T[i][1] - T[i + 1][1]); L.push([T[i][0], T[i][1], c]); } return L.reverse(); }
  // A mesma linha, encostada a um lado. o(estrada, sentido) dá os metros para a direita de quem vai
  desvia(P, o) {
    const n = P.length, D = [], O = []; for (let i = 1; i < n; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = hypot(dx, dz) || 1; D.push([-dz / l, dx / l, o(P[i][2], P[i][3] || 1)]); }
    for (let i = 0; i < n; i++) { const a = D[max(0, i - 1)], b = D[min(n - 2, i)], [x, z] = P[i], det = a[0] * b[1] - a[1] * b[0]; let px, pz; if (abs(det) > 0.3) { px = (a[2] * b[1] - b[2] * a[1]) / det; pz = (a[0] * b[2] - b[0] * a[2]) / det; } if (px === undefined || hypot(px, pz) > 2.6 * max(abs(a[2]), abs(b[2])) + 1) { const mx = a[0] + b[0], mz = a[1] + b[1], l = hypot(mx, mz), k = (a[2] + b[2]) / 2; if (l > 0.5) { px = mx / l * k; pz = mz / l * k; } else { px = a[0] * a[2]; pz = a[1] * a[2]; } } O.push([x + px, z + pz]); } return O;
  }
  // A que distância do meio se vai a pé nesta estrada e deste lado: no passeio, se estiver livre; senão junto à beira do alcatrão
  berma(e, s) {
    const id = `${e.id}:${s}`, B = this.bermas, ja = B.get(id); if (ja !== undefined) return ja; const F = this.g.focus, T = e.pts, S = []; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz) || 1; for (let t = min(6, l / 2); t < l; t += 9) S.push([a[0] + dx / l * t, a[2] + dz / l * t, -dz / l, dx / l]); }
    /* longe de mais para já ter importância: fica para quando se lá chegar */ if (!S.some(q => hypot(q[0] - F.x, q[1] - F.z) < 90)) return e.hw - 0.7; let r = 0; for (const k of [e.hw + 1.3, e.hw + 0.5, e.hw - 0.8, e.hw * 0.5]) { let mal = 0; for (const [x, z, nx, nz] of S) if (!this.vago(x + nx * s * k, z + nz * s * k)) mal++; if (mal <= S.length * 0.15) { r = k; break; } } B.set(id, r); return r;
  }
  // Cabe uma pessoa em pé neste sítio?
  vago(x, z) { const g = this.g, y = this.chao(x, z), P = g.phys, r = P.cast(x, y + 1.7, z, 0, -1, 0, 1.4); if (r) return false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (P.cast(x, y + 0.75, z, a, 0, b, 0.42)) return false; return true; }
  // A altura do que se pisa: fora do centro as estradas estão mais altas do que o terreno
  chao(x, z) { const g = this.g, y = max(SEA, g.city.ground(x, z)), h = g.phys.cast(x, y + 1.3, z, 0, -1, 0, 2.2); return h ? y + 1.3 - h.timeOfImpact : y; }
  livre(ax, az, bx, bz) { const l = hypot(bx - ax, bz - az); if (l < 0.6) return true; const dx = (bx - ax) / l, dz = (bz - az) / l, ya = this.chao(ax, az), yb = this.chao(bx, bz); for (const h of [0.75, 1.3]) { const m = hypot(l, yb - ya); if (this.g.phys.cast(ax, ya + h, az, dx * l / m, (yb - ya) / m, dz * l / m, m - 0.2)) return false; } return true; }
  // A grelha do chão à volta de um ponto (js/acontece/sitio.js). Guardam-se duas: a de onde se está e a de para onde se vai
  grelha(k, x, z, raio) { const C = this[k]; if (C && C.raio >= raio && hypot(C.cx - x, C.cz - z) < C.raio - raio + 3) return C; const N = this[k] = new Chao(this.g.city, x, z, raio + 14); N.raio = raio + 14; N.cx = x; N.cz = z; return N; }
  // Do sítio onde se está, a pé, direito ao alvo: a direito se der, senão à volta das paredes. null se for melhor ir pela rua
  direito(ax, az, bx, bz, q) { if (this.livre(ax, az, bx, bz)) return [[ax, az], [bx, bz]]; const T = this.volta('gf', ax, az, bx, bz, hypot(ax - bx, az - bz)); if (!T) return null; let l = 0; for (let i = 1; i < T.length; i++) l += hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]); return l < 150 ? T : null; }
  // A volta que se dá a pé entre dois pontos próximos. Refaz-se só quando se sai dela
  volta(k, ax, az, bx, bz, d) {
    const V = (this.vt ||= {}), v = V[k], T = this.g.time; if (v && hypot(v.b[0] - bx, v.b[1] - bz) < 1.2 && T - v.t < 25) { if (!v.T) { if (T - v.t < 6 && hypot(v.a[0] - ax, v.a[1] - az) < 6) return null; } else { let m = 2.6, i0 = -1; for (let i = 1; i < v.T.length; i++) { const [px, pz] = v.T[i - 1], [qx, qz] = v.T[i], ex = qx - px, ez = qz - pz, t = clamp(((ax - px) * ex + (az - pz) * ez) / (ex * ex + ez * ez || 1), 0, 1), l = hypot(px + ex * t - ax, pz + ez * t - az); if (l < m) { m = l; i0 = i; } } if (i0 > 0) return [[ax, az], ...v.T.slice(i0)]; } }
    const C = this.grelha(k, bx, bz, ceil(min(74, d + 8))), r = atalho(C, ax, az, bx, bz); V[k] = { a: [ax, az], b: [bx, bz], t: T, T: r }; return r;
  }
  // Do fim da estrada até ao alvo
  ponta(a, q) { const d = hypot(a[0] - q.x, a[1] - q.z); if (d < 2 || d > 70 || this.g.player.car && d < 14 || this.livre(a[0], a[1], q.x, q.z)) return [[q.x, q.z]]; const T = this.volta('gf', a[0], a[1], q.x, q.z, d); return T ? T.slice(1) : [[q.x, q.z]]; }
  // De onde se está até à estrada: em que ponto da linha se entra e o que se anda até lá
  entrada(F, O) {
    let m = 1e9, i0 = 1, p = O[0], T0 = 0; for (let i = 1; i < min(O.length, 6); i++) { const a = O[i - 1], b = O[i], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((F.x - a[0]) * ex + (F.z - a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1), x = a[0] + ex * t, z = a[1] + ez * t, l = hypot(x - F.x, z - F.z); if (l < m - 0.5) { m = l; i0 = i; p = [x, z]; T0 = t; } } const o = { i: i0, t: T0, L: [p] }; if (m < 5) return o; o.L = [[F.x, F.z], p];
    if (m > 70 || this.livre(F.x, F.z, p[0], p[1])) return o; o.L = this.volta('gi', F.x, F.z, p[0], p[1], m) || o.L; return o;
  }
  // O sítio do percurso a que faltam c metros
  em(c, o = []) { const L = this.L, n = L.length; if (c >= L[0][2]) { o[0] = L[0][0]; o[1] = L[0][1]; return o; } let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m][2] > c) a = m; else b = m; } const p = L[a], q = L[b], t = clamp((p[2] - c) / (p[2] - q[2] || 1), 0, 1); o[0] = p[0] + (q[0] - p[0]) * t; o[1] = p[1] + (q[1] - p[1]) * t; return o; }

  // ---------- As setas ----------
  pinta(q) {
    const g = this.g, L = this.L, M = g.player.car ? RODA : PE, A = this.pos.array, B = this.fase.array, c0 = L.length > 1 ? L[0][2] : 0, a = [], b = [], h = M.passo * 0.55, Y = this.y; let n = 0; if (Y.size > 160) Y.clear(); if (this.modo !== M) { this.modo = M; Y.clear(); } const fim = max(1.4, (q?.r || 1) * 0.9), k0 = ceil((c0 - M.ate - (M === RODA ? 40 : 6)) / M.passo), k1 = floor((c0 - M.de * 0.4) / M.passo);
    if (c0 > fim + 1) for (let k = k1; k >= max(k0, ceil(fim / M.passo)) && n < MAX; k--) {
      const c = k * M.passo; this.em(c + h, a); this.em(c - h, b); let dx = b[0] - a[0], dz = b[1] - a[1]; const l = hypot(dx, dz); if (l < 0.3) continue; dx /= l; dz /= l; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, H = M.alto, W = M.larg; let y = Y.get(k); if (!y || hypot(y[0] - x, y[1] - z) > 0.3 || abs(y[2] * dz - y[3] * dx) > 0.12) { y = [x, z, dx, dz, this.chao(x - dx * H, z - dz * H), this.chao(x + dx * H, z + dz * H), this.chao(x, z)]; /* num degrau a seta fica por cima dele, nunca meio enterrada */ if (abs(y[4] - y[5]) < 0.4) { const s = max(0, y[6] - (y[4] + y[5]) / 2); y[4] += s; y[5] += s; } else y[4] = y[5] = y[6]; Y.set(k, y); }
      const i = n * 12, X = y[0], Z = y[1], ux = y[2], uz = y[3], sx = -uz * W, sz = ux * W, ya = y[4] + 0.05, yb = y[5] + 0.05; A[i] = X - ux * H - sx; A[i + 1] = ya; A[i + 2] = Z - uz * H - sz; A[i + 3] = X - ux * H + sx; A[i + 4] = ya; A[i + 5] = Z - uz * H + sz; A[i + 6] = X + ux * H + sx; A[i + 7] = yb; A[i + 8] = Z + uz * H + sz; A[i + 9] = X + ux * H - sx; A[i + 10] = yb; A[i + 11] = Z + uz * H - sz; B.fill(k * (M === PE ? 1 : 1.6), n * 4, n * 4 + 4); n++;
    }
    if (!this.on) n = 0; this.setas.geometry.setDrawRange(0, n * 6); this.n = n; if (n) { this.pos.needsUpdate = this.fase.needsUpdate = true; this.un.f.value.set(M.de * 0.7, M.de * 1.35, M.ate * 0.7, M.ate); }
  }

  // ---------- A cada imagem, depois de a câmara estar no sítio ----------
  passa(dt) {
    const g = this.g, p = g.player, n = g.n, vale = this.on && g.state === 'play' && !g.cut && !g.menuOpen && !n.vista && !n.falando && !g.dying, q = vale || g.menuOpen ? this.alvo() : null; if (this.velho !== g.route) { this.velho = g.route; this.refaz(); this.velho = g.route; this.pinta(q); }
    const on = !!q && vale; this.k = damp(this.k, on ? 1 : 0, on ? 5 : 14, dt); const cor = q && corDe(q.tipo); if (cor && cor !== this.cor) { this.cor = cor; this.un.c.value.set(cor); this.luz.material.uniforms.c.value.set(cor); this.e.style.setProperty('--c', cor); }
    const F = g.focus, d = q ? hypot(q.x - F.x, q.z - F.z) : 0; this.d = d; this.setas.visible = this.k > 0.02 && this.n > 0 && !!q && this.anda && d > 3; if (this.setas.visible) { this.un.j.value.copy(F); this.un.a.value = this.k; }
    // A coluna: mais larga ao longe, para não passar de um risco; ao pé do sítio já lá está o anel da marca
    const lz = this.luz, al = on && !n.dentro ? clamp((d - 16) / 14, 0, 1) : 0; lz.visible = al > 0.01; if (lz.visible) { const r = clamp(d * 0.0055, 0.4, 2.6); lz.position.set(q.x, q.y, q.z); lz.scale.set(r, 85, r); lz.material.uniforms.k.value = 0.72 * al * this.k; }
    if (on) (g.avisos.ind ||= null)?.passa(q, this.L.length > 1 && !n.dentro ? this.L[0][2] : d, dt); this.sinal(q, on, d, dt);
  }
  sinal(q, on, d, dt) {
    const g = this.g, e = this.e, de = g.n.dentro ? 2.2 : max(4, (q?.r || 0) + 1.5), ver = on && d > de; if (e.hidden === ver) { e.hidden = !ver; this.sx = undefined; } if (!ver) return; const c = g.camera, v = this.v.set(q.x, q.y + (q.r > 2.1 ? 3 : 2.35), q.z).applyMatrix4(c.matrixWorldInverse), W = tela.w, H = tela.h, f = H / 2 / tan(c.fov * PI / 360), T = g.tel;
    // Por onde o sinal pode andar sem tapar o mapa, as contas e os botões. No computador, a coluna da direita cresce com a lista de jogadores e com os
    // eventos: mede-se de meio em meio segundo, e o sinal passa ao lado dela e do mapa pequeno
    if (!T && (this.tm = (this.tm || 0) - dt) < 0) { this.tm = 0.5; const a = (this.eR ??= $('#right')).getBoundingClientRect(), b = (this.eL ??= $('#left')).getBoundingClientRect(); this.mg = [a.left - 46, a.bottom + 46, b.right + 40, b.top - 22]; }
    /* no telemóvel, passa ao lado das acções laranja que apareçam por cima dos botões */ if (T && (this.tm = (this.tm || 0) - dt) < 0) { this.tm = 0.3; const a = (this.eA ??= $('#accoes'))?.getBoundingClientRect(); this.mt = a && a.height > 20 && a.width > 20 ? [a.left - 44, a.top - 30] : null; }
    const m = T ? null : this.mg, mt = T ? this.mt : null, x0 = W * (T ? 0.2 : 0.07) + (T ? 26 : 30), x1 = W - (W * (T ? 0.2 : 0.07) + (T ? 26 : 30)), y0 = T ? max(64, H * 0.2) : H * 0.13, y1 = H * (T ? 0.6 : 0.72), dir = y => (mt && y > mt[1] ? max(W * 0.5, min(x1, mt[0])) : m && m[0] > W / 2 && y < m[1] ? min(x1, m[0]) : x1), esq = y => (m && m[3] > 0 && y > m[3] ? max(x0, m[2]) : x0), frente = v.z < -0.3, px = W / 2 + v.x / -v.z * f, py = H / 2 - v.y / -v.z * f, yd = clamp(py - 20, y0, y1), dentro = frente && px > esq(yd) && px < dir(yd); let x, y, a = 0;
    if (dentro) { x = px; y = yd; if (py - 20 < y0 - 30) a = PI; } else { if (!(v.z > 0 && abs(v.x) < abs(v.z) * 0.3)) this.lx = v.x < 0 ? -1 : 1; const s = this.lx || 1, tras = v.z > 0; y = y0 + (y1 - y0) * (tras ? 0.78 : 0.45); x = s > 0 ? dir(y) : esq(y); a = -s * PI / 2 * (tras ? 0.62 : 1); }
    if (this.sx === undefined || (dentro && this.de)) { this.sx = x; this.sy = y; } else { this.sx = damp(this.sx, x, 14, dt); this.sy = damp(this.sy, y, 14, dt); if (dentro && abs(this.sx - x) + abs(this.sy - y) < 3) this.de = 1; } if (!dentro) this.de = 0; this.sa = this.sa === undefined ? a : this.sa + wrapAngle(a - this.sa) * min(1, dt * 14);
    e.style.transform = `translate3d(${this.sx.toFixed(1)}px,${this.sy.toFixed(1)}px,0)`; const r = this.sa.toFixed(2); if (r !== this.ar) { this.ar = r; this.ei.style.transform = `rotate(${r}rad)`; } const o = (clamp((d - de) / 3, 0, 1) * (g.input.aim ? 0.45 : 1)).toFixed(2); if (o !== this.ao) { this.ao = o; e.style.opacity = o; }
    if ((this.tx = (this.tx || 0) - dt) < 0 || abs(d - this.td) > 15) { this.tx = 0.2; this.td = d; const I = q.tipo === 'sai' ? SAI : q.tipo === 'meu' ? NADA : g.avisos.ind?.q || NADA, t = q.tipo === 'sai' ? SAI.v : I.v && d < 40 ? `${I.v} · ${longe(d)}` : longe(d); if (t !== this.txt) this.eb.textContent = this.txt = t; if (I.i !== this.ig) { this.ig = I.i; this.eg.innerHTML = I.i ? icone(I.i) : ''; e.classList.toggle('com', !!I.i); } }
  }

  // ---------- Ir já para lá ----------
  // Poupa a viagem a quem não a quer fazer: escurece e aparece-se ao pé de quem chama, virado para lá. O carro vem também e fica na rua
  async vai(q, nome) {
    const g = this.g, F = g.n.m.frota, p = g.player, v = p.car, meu = v && !v.boat && !v.voa && !p.alheio && !v.remoto && v.driver === 'player' ? v : null; if (hypot(q.x - g.focus.x, q.z - g.focus.z) < 12) { g.hud.toast('Já estás ao pé'); return false; }
    return g.rede.vai(() => { const s = g.rede.lugarAoPe(q.x, q.z), o = { x: s.x, z: s.z, y: g.city.ground(s.x, s.z) + 0.06, yaw: atan2(q.x - s.x, q.z - s.z) }; g.traffic.desocupa(q.x, q.z); if (meu && !meu.removed && !meu.dead && F) { const l = F.lugarLivre(meu.S, q, 6, 60); if (Number.isFinite(l?.x)) { meu.teleport(l.x, g.city.ground(l.x, l.z) + 0.25, l.z, l.yaw || 0); meu.ctl.hand = 1; } } return o; }, nome || 'Chegaste');
  }
}
