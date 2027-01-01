// A Noite das Máquinas: todas as noites, na via das boxes do Autódromo da Banda, os donos dos carros mais bonitos de Luanda encostam-nos lado a lado, com
// luz por baixo e música. Pode-se ver cada um, falar com quem o trouxe, mostrar o nosso e fazer um arranque a dois na recta de trás, com aposta. Só gente
// adulta. Quem recebe é uma das pessoas ricas da cidade (js/ricos/gente.js), com os seus seguranças. Chama-o js/mod/autodromo.js, só de noite e ao perto.
import * as THREE from 'three';
import { Vehicle } from '../vehicle.js';
import { pedeGeo } from '../carbody.js';
import { SPECS } from '../carros/modelos.js';
import { modeloDe, nomeDe } from '../marcas.js';
import { Montagem } from '../civica/palco.js';
import { POSE } from '../gente/poses.js';
import { RICOS, convida } from '../ricos/gente.js';
import { R } from '../physics.js';
import { col } from '../geo.js';
import { clamp, fmtKz, rng } from '../util.js';
import { Arco } from './arco.js';
import { Prova } from './prova.js';
import { linha } from './autodromo.js';
import { pista } from './tracado.js';
import { forca, serve } from './rivais.js';
const { abs, min, max, hypot, atan2, sin, cos, PI, floor, round, random, log, pow, exp } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), pick = L => L[floor(random() * L.length)], rnd = (a, b) => a + (b - a) * random(), seg = t => `${t.toFixed(2).replace('.', ',')} s`;

export const ABRE = 19.4, FECHA = 23.6, CENTRO = { x: 1514.6, z: 492 };
const CHAO = 0.035, VIRA = -1.13, PASSO = 5.7, PRIMEIRO = 508.6, MEU = { x: 1517.3, z: 520.6 }, MESA = { x: 1514.8, z: 463.5 }, TRANCA = 'Está à mostra. Fala com quem o trouxe.', METROS = 250;
// Quem traz as máquinas: id, carro, luz por baixo, mao (quanto sabe arrancar) e o que diz
export const DONOS = [
  { id: 'ruca', nome: 'Mano Ruca', look: ['elego2', 0], tipo: 'raio', cor: '#e9e6df', luz: '#36c5d8', mao: 0.955, max: 2000, ola: ['Ouves? Nada. É mesmo assim que ele anda.', 'Chega aqui. Não morde nem faz barulho.'], carro: 'Eléctrico. Quando dás conta, já lá vai.',
    diz: { antes: ['Não vais ouvir nada. Só ver-me passar.'], passa: ['Silêncio a passar!'], ganha: ['Sem barulho e sem gasolina.'], perde: ['Faltou-me bateria. Ou jeito.'] } },
  { id: 'siro', nome: 'Kota Siro', look: ['elego1', 0], tipo: 'batuque', cor: '#8a1f24', luz: '#ff7a2a', mao: 0.97, max: 2000, ola: ['Ouviste aquele motor? É o meu batuque.', 'Jovem, isto é carro de antigamente com roupa nova.'], carro: 'Motor à frente, força atrás. Trata-o com respeito.',
    diz: { antes: ['Quando ele roncar, tapa os ouvidos.'], passa: ['Dá licença ao mais velho!'], ganha: ['Kota que é kota não perde na recta.'], perde: ['Bem conduzido, jovem. Bem conduzido.'] } },
  { id: 'tininha', nome: 'Tininha Curva', look: ['elega3', 0], tipo: 'kalandula', cor: '#1f5b50', luz: '#6fe0a0', mao: 0.985, max: 5000, ola: ['Podes olhar. Com os olhos, não com as mãos.', 'Lavei-a três vezes hoje. Três!'], carro: 'Tem o nome das quedas, mas quem cai és tu.',
    diz: { antes: ['Olha bem para a traseira. É o que vais ver.'], passa: ['Adeusinho!'], ganha: ['Foi um gosto. Para mim.'], perde: ['Está bem. Hoje foste melhor do que eu.'] } },
  { id: 'isidro', nome: 'Isidro Fumo', look: ['elego4', 0], tipo: 'bravo', cor: '#d9531e', luz: '#ffb02e', mao: 0.96, max: 2000, ola: ['Este vai a todo o lado. Até onde não há estrada.', 'Sobe aí, wi! Ah, não. Está encerado.'], carro: 'Duas toneladas e meia, e mesmo assim arranca.',
    diz: { antes: ['Vou deixar-te poeira para a semana toda.'], passa: ['Sai da frente, que isto pesa!'], ganha: ['Carrinha também corre, viste?'], perde: ['Na lama era outra conversa.'] } },
  { id: 'kudi', nome: 'Kudi Bala', look: ['elega2', 0], tipo: 'negra', cor: '#17181c', luz: '#b05cff', mao: 1.0, max: 5000, ola: ['A noite é dela. Eu só a conduzo.', 'Vieste ver ou vieste perder?'], carro: 'Preta por fora, preta por dentro. E rápida.',
    diz: { antes: ['Pestaneja e já fui.'], passa: ['Tchau, tchau!'], ganha: ['Bala é bala.'], perde: ['Quero a desforra. Amanhã, aqui.'] } },
  { id: 'mbala', nome: 'Mbala Trovão', look: ['elego5', 0], tipo: 'trovoada', cor: '#2c5fa8', luz: '#ff3b5c', mao: 1.02, max: 5000, ola: ['Há poucas iguais no país. Esta é minha.', 'Cuidado com o cinto, que prende no espelho.'], carro: 'Duzentos em menos de cinco segundos. Mede tu.',
    diz: { antes: ['Primeiro vês a luz. Depois ouves o trovão.'], passa: ['Troveja, menina, troveja!'], ganha: ['Chuva passa. Trovão fica.'], perde: ['Como é que… Mostra-me esse motor!'] } },
  { id: 'djoca', nome: 'Djoca Capota', look: ['elego3', 0], tipo: 'restinga', cor: '#e8c34a', luz: '#ff5fae', mao: 0.965, max: 2000, ola: ['Capota em baixo, música em cima. É assim.', 'Cheira a mar, não cheira? É dos bancos.'], carro: 'Feita para a marginal, ao fim da tarde.',
    diz: { antes: ['Segura o chapéu, que vem vento!'], passa: ['Olha o vento!'], ganha: ['E sem despentear.'], perde: ['Com a capota em baixo pesa mais, é isso.'] } },
];
// Os carros desta noite: o de quem recebe e os de alguns donos, que vão rodando com os dias
export function programa(dia, quantos) { const d = ((dia % DONOS.length) + DONOS.length) % DONOS.length, h = RICOS[convida(dia)]; return [{ host: h, tipo: h.carro[0], cor: h.carro[1], luz: '#ffd9a0', nome: h.nome }, ...DONOS.map((_, k) => DONOS[(k + d * 2) % DONOS.length]).slice(0, quantos - 1)]; }
// Nota de uma máquina, de 0 a 10: o que vale, o estado, a limpeza e o que se mexeu nela
export const notaDe = (preco, { vida = 1, sujo = 0, mexido = 0 } = {}) => clamp(clamp(log(max(preco, 20000) / 20000) / log(110), 0, 1) * 6.4 + 1.5 * clamp(vida, 0, 1) + 1.4 * (1 - clamp(sujo * 2.2, 0, 1)) + 0.7 * clamp(mexido, 0, 1), 0, 10);
const PREMIO = [4000, 2000, 1000], DEF = { id: 'arranque', nome: 'Arranque a dois', bairro: 'Recta de trás do autódromo', fecha: false, voltas: 1, partida: 13, recta: true, arranque: true, meta: METROS, linha: () => recta() };
// A recta de trás e a curva que vem a seguir, para haver onde parar
const recta = () => { const L = linha(), i = L.findIndex((p, k) => k > 20 && p[0] > 1555 && p[1] > 178); return L.slice(i).map(p => [p[0], p[1], p[2], 1]); };

export class Maquinas {
  constructor(A) {
    const g = this.g = A.g; this.A = A; this.n = g.n; this.y = g.city.ground(1514, 480); this.C = []; this.fila = []; this.t = 0; this.on = false; this.prova = null; this.ult = null;
    this.n.m.musica?.coluna({ id: 'maquinas', x: MESA.x, y: this.y + 1.8, z: MESA.z, genero: 'afrohouse', raio: 88, volume: 1.35, quando: () => this.on && !this.prova });
    this.n.ouve('disparo', (x, z) => { if (this.on && hypot(x - CENTRO.x, z - CENTRO.z) < 60) this.medo = g.time + 9; });
  }
  get N() { return this.A.N; }
  aberta() { const h = this.g.sky.hour; return h >= ABRE && h < FECHA; }

  // ---------- De noite monta, de madrugada desmonta ----------
  update(dt, liga) {
    const g = this.g, F = g.focus, d = hypot(CENTRO.x - F.x, CENTRO.z - F.z); if (this.prova) { this.prova.update(dt); if (this.prova) this.mede(dt); }
    const quer = this.aberta() && !this.n.dentro && !(liga && g.tel) && !this.prova && d < (this.on ? 250 : 215); if (quer !== this.on) quer ? this.monta() : this.desmonta(); if (!this.on) return; this.d = d;
    if (this.fila.length && (this.t -= dt) < 0) { this.t = 0.09; this.fila.shift()(); } const c = g.player.car; if (c && c.driver === 'player' && serve(c) && !c.exposto) this.ult = c;
    if (d < 70) { this.vida(dt); this.convites(d); }
  }
  monta() {
    const g = this.g, n = this.n, dia = this.dia = n.m.ricos?.hoje ?? 0, q = g.tel || g.Q.leve ? 4 : g.Q.cars < 14 ? 5 : 7; this.on = true; this.P = programa(dia, q); this.t = 0; this.medo = 0;
    for (const p of this.P) pedeGeo(p.tipo, 0, 400); this.fila = [() => this.palco(), ...this.P.map((p, k) => () => this.encosta(p, k)), () => this.luzes(), () => this.povo()];
  }
  desmonta() { const g = this.g, M = n => { const L = this.n.m.gente?.mult?.L; L?.find(G => G.id === n)?.tira(); }; this.on = false; this.fila = []; for (const c of this.C) { c.v?.remove(); if (c.e && !c.e.gone) g.peds.remove(c.e); } this.C = []; this.M?.tira(); this.M = null; if (this.L) { this.L.removeFromParent(); this.L.dispose(); this.L = null; } for (const k of ['maqveem', 'maqdanca', 'maqdj']) M(k); }
  // O carro, parado e fechado à chave, e o dono ao lado
  encosta(p, k) {
    const g = this.g, S = SPECS[p.tipo], z = PRIMEIRO - k * PASSO, x = 1517.5, y = this.y + CHAO; g.traffic.desocupa(x, z, 3.5); const v = new Vehicle(g, p.tipo, p.cor, V(x, y, z), VIRA, { dirt: 0, gasto: [0, 0, 0, 0], rosto: 0, capota: true, full: false }); v.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true); v.keep = v.exposto = v.acesa = true; v.lock = TRANCA; v.ctl.hand = 1; v.contacts = 4; for (const w of v.wheels) w.hit = true; v.wheels[0].steer = v.wheels[1].steer = 0.34;
    const c = { p, k, v, x, z, e: null, som: null }; this.C.push(c); v.step = dt => { v.pp.copy(v.pos); v.pq.copy(v.quat); this.ronca(c, dt); }; if (k % 3 === 2) v.porta('capo', 1e9, 1, true); if (p.host) return;
    /* do lado de lá do capot, para não tapar o carro a quem chega da entrada */ const o = v.world(V(-S.W / 2 - 0.62, 0, S.L * 0.24), V(0, 0, 0)), yaw = atan2(CENTRO.x - 3 - o.x, o.z + 1.2 - o.z), e = g.peds.spawn({ pos: V(o.x, y, o.z), look: p.look[0], set: { yaw, keep: true, friend: true, fica: true, variante: p.look[1], st: 'idle', wt: 1e9 } }); if (!e) return; e.yaw = yaw; e.nome = p.nome; c.e = e; c.yaw = yaw; c.tg = rnd(1, 5);
    e.ia = () => { const J = g.player, dx = J.pos.x - e.pos.x, dz = J.pos.z - e.pos.z; return { tx: 0, tz: 0, sp: 0, yaw: !J.car && hypot(dx, dz) < 4.5 ? atan2(dx, dz) : yaw, k: 4, livre: true }; };
  }
  // A luz por baixo dos carros: um só desenho para todos
  luzes() {
    const g = this.g, c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext?.('2d'); if (!x) return; const G = x.createRadialGradient(32, 32, 4, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.55, 'rgba(255,255,255,.62)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c), geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), m = this.L = new THREE.InstancedMesh(geo, mt, this.C.length), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), VIRA), k = new THREE.Color(); m.dispose = () => { geo.dispose(); mt.dispose(); t.dispose(); };
    this.C.forEach((o, i) => { const S = o.v.S; m.setMatrixAt(i, M.compose(V(o.x, this.y + CHAO + 0.02, o.z), q, V(S.W + 1.7, 1, S.L + 1.5))); m.setColorAt(i, k.set(o.p.luz).multiplyScalar(0.85)); }); m.renderOrder = 2; m.computeBoundingSphere(); g.scene.add(m);
  }
  // Mesa do som, colunas, letreiro, cones e o lugar de quem chega
  palco() {
    const g = this.g, M = this.M = new Montagem(g, MESA.x, this.y + CHAO, MESA.z, 0), pr = '#17181b', fe = '#3a3d42'; for (const s of [-1, 1]) { M.tubo([[s * 4.4, 0, -0.5], [s * 4.4, 4.5, -0.5]], 0.07, fe); M.caixa(s * 4.4, 0, -0.5, 0.7, 0.06, 0.7, fe); M.solido(s * 4.4, 0, -0.5, 0.2, 4, 0.2); M.caixa(s * 3.15, 0, 0, 0.95, 2.1, 0.8, pr, { solido: true }); for (const [y, r] of [[0.55, 0.34], [1.24, 0.3], [1.8, 0.14]]) { M.a.sphere(s * 3.15, y, 0.4, r, r, 0.045, col('#4a4d52'), null, 12, 6); M.a.sphere(s * 3.15, y, 0.43, r * 0.45, r * 0.45, 0.05, col('#0c0d0f'), null, 10, 5); } M.caixa(s * 3.15, 2.14, 0.3, 0.9, 0.06, 0.06, s > 0 ? '#ff3b9a' : '#36c5d8', { neon: 2.2 }); }
    M.tubo([[-4.4, 4.45, -0.5], [4.4, 4.45, -0.5]], 0.07, fe); M.tubo([[-4.4, 4.1, -0.5], [4.4, 4.1, -0.5]], 0.04, fe); for (const x of [-3, -1, 1, 3]) { M.caixa(x, 4.18, -0.34, 0.3, 0.22, 0.26, pr); M.caixa(x, 4.22, -0.2, 0.22, 0.14, 0.03, ['#ff3b9a', '#ffd34a', '#36c5d8', '#b05cff'][(x + 3) / 2], { neon: 2.6 }); }
    M.caixa(0, 0, 0, 2.5, 1.02, 0.8, pr, { solido: true }); M.caixa(0, 0.94, 0.41, 2.5, 0.05, 0.03, '#ffd34a', { neon: 2.4 }); M.caixa(0, 0.06, 0.41, 2.5, 0.05, 0.03, '#ff3b9a', { neon: 2.4 }); for (const s of [-1, 1]) { M.caixa(s * 0.62, 1.02, -0.05, 0.56, 0.07, 0.5, '#2a2d33'); M.a.lathe(s * 0.62, -0.05, [[0.19, 1.09], [0.19, 1.105], [0.02, 1.11]], 14, col('#0c0d0f')); } M.caixa(0, 1.02, -0.05, 0.4, 0.1, 0.5, '#23262b');
    M.quadro(0, 3.35, -0.42, 0, 7.6, 1.15, (c, w, h) => { const G = c.createLinearGradient(0, 0, w, 0); G.addColorStop(0, '#3a1152'); G.addColorStop(1, '#0d3a56'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6df'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 ${h * 0.62}px "Lilita One",sans-serif`; c.fillText('NOITE DAS MÁQUINAS', w / 2, h * 0.5, w * 0.94); }, { brilho: 0.75, px: 96 });
    /* o lugar reservado para quem chega */ const a = MEU.x - MESA.x, b = MEU.z - MESA.z, f = (x0, z0, x1, z1) => M.a.top(x0, z0, x1, z1, 0.015, col('#e8c34a')); for (const s of [-1, 1]) f(a - 3, b + s * 1.9 - 0.06, a + 3, b + s * 1.9 + 0.06); f(a + 2.94, b - 1.9, a + 3.06, b + 1.9); for (const [x, z] of [[a - 3, b - 2.3], [a - 3, b + 2.3], [-3.6, 4.2], [4.2, 4.6]]) { M.a.lathe(x, z, [[0.2, 0], [0.2, 0.04], [0.13, 0.05], [0.035, 0.52], [0, 0.53]], 10, col('#f0652f')); M.a.lathe(x, z, [[0.098, 0.2], [0.07, 0.32]], 10, col('#f4efe2')); } M.acaba(); M.mostra(true);
  }
  povo() {
    const g = this.g, G = this.n.m.gente?.mult, y = this.y + CHAO, r = rng(77 + this.dia), L = []; if (!G) return; const J = ['elega1', 'elega5', 'elega6', 'elega7', 'elega8', 'elego2', 'elego3', 'elego5', 'jov4', 'jov8', 'jov10', 'noite1', 'noite2', 'artista'];
    for (const c of this.C) for (const s of c.k % 2 ? [-1.1, 0.9] : [0.2]) { const x = 1512.5 - r() * 1.5, z = c.z + s + (r() - 0.5) * 0.5; L.push([x, y, z, atan2(c.x - 1.4 - x, c.z + 0.6 - z), J[floor(r() * J.length)], floor(r() * 4)]); }
    const A = G.grupo({ id: 'maqveem', x: 1512, z: 492, raio: 20, lugares: L, pose: 'olha' }); A.g.forEach((e, i) => { e.kk = [POSE.filma, POSE.conversa, POSE.olha, POSE.aponta, POSE.ri, POSE.fotografa][i % 6]; }); G.grupo({ id: 'maqdanca', x: MESA.x, y, z: MESA.z + 5.4, raio: 3, n: g.tel ? 5 : 9, looks: J, pose: 'danca', virado: MESA }); const D = G.grupo({ id: 'maqdj', x: MESA.x, z: MESA.z - 0.85, raio: 0.5, lugares: [[MESA.x, y, MESA.z - 0.85, 0, 'artista', 1]], pose: 'olha' }); D.g[0].kk = POSE.dj;
  }
  // Ronco a pedido: a rotação sobe duas vezes e os médios piscam
  ronca(c, dt) { const s = c.som; if (!s) return; s.t += dt; const t = s.t, k = t < 0.5 ? t / 0.5 : t < 1.1 ? 1 - (t - 0.5) / 0.9 : t < 1.7 ? 0.35 + (t - 1.1) : t < 3 ? max(0.1, 0.95 - (t - 1.7) * 0.8) : 0.08; s.som.rot = k; s.som.carga = 0.25 + k * 0.6; c.v.farois = t < 0.25 || t > 0.5 && t < 0.8 || undefined; c.v.pos.y = c.y0 + sin(t * 46) * 0.0035 * k; if (t > 3.8) { c.som = null; c.v.pos.y = c.y0; c.v.farois = undefined; const F = this.g.audio.fontes; if (Array.isArray(F)) { const i = F.indexOf(s); if (i >= 0) F.splice(i, 1); } else F?.delete?.(s); } }
  acelera(c) { if (c.som) return; c.y0 ??= c.v.pos.y; const s = c.som = { t: 0, pos: c.v.pos, S: c.v.S, kind: c.v.kind, som: { rot: 0.1, carga: 0.3 } }, F = this.g.audio.fontes; Array.isArray(F) ? F.push(s) : F?.add?.(s); for (const o of this.C) if (o.e && o !== c && random() < 0.5) o.e.gesto?.(pick([POSE.festeja, POSE.palmas, POSE.ri]), 2.5); }
  vida(dt) { const g = this.g; for (const c of this.C) { const e = c.e; if (!e || e.gone) continue; if (this.medo > g.time) { if (!c.as) { c.as = true; e.gesto?.(POSE.encolhe, 8); } continue; } c.as = false; if ((c.tg -= dt) < 0) { c.tg = rnd(5, 11); e.gesto?.(pick([POSE.patrao, POSE.mostra, POSE.bolsos, POSE.conversa, POSE.telefona]), rnd(3, 6)); } } }

  // ---------- O que se pode fazer ----------
  convites(d) {
    const g = this.g, n = this.n, J = g.player, c = J.car; if (g.missions.run || n.act || this.medo > g.time) return;
    if (c) { if (c !== this.ult || c.driver !== 'player' || c.speed > 0.7 || this.N.m || !n.livre({ carro: true, sala: false }) || abs(c.pos.x - MEU.x) > 3.4 || abs(c.pos.z - MEU.z) > 2.4) return; if (n.accao('maq:mostra', 'Mostrar a tua máquina', { tecla: 'G', d: 0.3 })) this.mostraMinha(c); return; }
    if (!n.livre({ sala: false })) return; let b = null, m = 2.9; for (const q of this.C) if (q.e && !q.e.gone) { const k = hypot(q.e.pos.x - J.pos.x, q.e.pos.z - J.pos.z); if (k < m) { m = k; b = q; } } if (b) n.ensina('maquinas'); if (b && n.accao('maq:fala', `Falar com ${b.p.nome}`, { d: 0.35 })) this.fala(b).catch(e => n.erro('maquinas', e));
  }
  async fala(c) {
    const n = this.n, g = this.g, p = c.p, e = c.e, O = { corpo: e }; let ola = pick(p.ola); for (let k = 0; k < 4; k++) {
      const r = await n.conversa(p.nome, ola, [{ t: 'Que máquina é esta?', v: 'carro' }, { t: 'Arrancar contra ti', v: 'corre' }, { t: 'Deixa ouvir o motor', v: 'motor' }, { t: 'Só vim ver', v: '' }], O); if (!r || !this.on) return;
      if (r === 'motor') { const ele = SPECS[p.tipo].ele; this.acelera(c); ola = ele ? 'Pois. É isso mesmo que se ouve.' : 'Isto é música, wi.'; await n.espera(ele ? 0.8 : 2.4); continue; } if (r === 'corre') return this.combina(c);
      const q = modeloDe(p.tipo); await n.conversa(p.nome, [`${nomeDe(p.tipo)}. ${p.carro}`, `Dá ${q.vmax} à hora. Custa ${fmtKz(q.preco)} no stand.`], null, O); ola = 'Mais alguma coisa?';
    }
  }
  pronto() { return this.g.police.level > 0 ? 'Com a polícia atrás de ti? Nem pensar.' : ''; }
  async combina(c) {
    const g = this.g, n = this.n, p = c.p, O = { corpo: c.e }, nao = this.pronto(); if (nao) return n.conversa(p.nome, nao, null, O); if (this.N.g[p.id]) return n.conversa(p.nome, 'Hoje já me ganhaste. Amanhã há mais.', null, O); const kz = g.player.money;
    const a = await n.conversa(p.nome, `${METROS} metros, tu e eu. Quanto é que pões?`, [...[500, 2000, 5000].filter(v => v <= p.max).map(v => ({ t: fmtKz(v), v, ok: kz >= v })), { t: 'Só pela honra', v: -1 }, { t: 'Hoje não', v: 0 }], O); if (!a || !this.on) return; const u = this.ult, meu = u && !u.removed && !u.dead && u.health > 30 && !(u.driver && u.driver !== 'player') && hypot(u.pos.x - CENTRO.x, u.pos.z - CENTRO.z) < 160 ? u : null; let v = null;
    if (meu) { const r = await n.conversa(p.nome, 'E vens com quê?', [{ t: `Com o meu: ${meu.S.nome || nomeDe(meu.kind)}`, v: 1 }, { t: 'Empresta-me um', v: 2 }], O); if (!r || !this.on) return; if (r === 1) v = meu; } else if (!await n.conversa(p.nome, 'Sem carro? Um amigo empresta-te o dele. Anda.', null, O)) return;
    this.arranca({ p, a: max(0, a), v });
  }

  // ---------- O arranque a dois ----------
  arranca(o) {
    const g = this.g, n = this.n; if (this.prova || n.act) return; if (!this.Pr) { const it = pista(g, DEF.linha(), DEF); let r; do r = it.next(); while (!r.done); const P = this.Pr = r.value; for (let i = 0; i < P.n; i++) if (P.s[i] < METROS + 15) P.v[i] = 90; }
    if (o.a && !n.paga(o.a, 'Aposta')) return; const P = this.Pr, em = s => { let i = 0; while (i < P.n - 1 && P.s[i] < s) i++; return { x: P.cx[i], z: P.cz[i], y: g.city.ground(P.cx[i], P.cz[i]), yaw: atan2(P.tx[i], P.tz[i]), W: P.w[i] + 4.4 }; }; this.arcos = [new Arco(g, em(0), { nome: 'ARRANQUE', cor: '#7a2ea0' }), new Arco(g, em(METROS), { nome: 'META', cor: '#7a2ea0' })]; this.o = o; this.ganhou = false; const D = o.p, mao = D.mao;
    const rival = { nome: D.nome, look: D.look, cor: D.cor, carro: Array(7).fill(D.tipo), arte: 1, gana: 0.4, nitro: 0.8, falha: 1e9, diz: D.diz, tune: (S, f) => clamp(f * 2.5 * S.mass / S.torque, 0.6, 6) }; this.alvo = null;
    this.R = { top: 0, cem: 0 }; const p = new Prova(this, P, this.arcos[0], { modo: 'corrida', nivel: 3, v: o.v, rival, empresta: 'rua' }); if (!p.comeca()) { p.caixa.remove(); this.tiraArcos(); if (o.a) n.recebe(o.a, 'Aposta devolvida'); return; } this.prova = p; this.pol = g.police.on; g.police.on = false;
  }
  tiraArcos() { for (const a of this.arcos || []) a.tira(); this.arcos = null; }
  mede() { const p = this.prova, v = p.v; if (!v || p.st !== 'corre' && p.st !== 'fim') return; this.ritmo(p, v); if (p.st !== 'corre') return; this.R.top = max(this.R.top, v.speed); if (!this.R.cem && v.speed * 3.6 >= 100) this.R.cem = p.T; }
  /* O rival anda pelo que vale o nosso carro: sabe-se em quanto tempo um arranque perfeito faz os 250 metros com esta força, e ele faz um pouco mais, conforme o jeito que tem.
     Quem arranca bem e guarda o nitro para a altura certa ganha; quem patina ou chega tarde ao acelerador perde por pouco. */
  ritmo(p, v) {
    const q = p.C.find(c => c.r); if (!q?.a || q.fim || q.v.removed) return; const S = q.v.S, f = forca(v), A = this.alvo ||= { T: 4.91 * pow(f, -0.35) * (1.05 + (1 - this.o.p.mao) * 1.15 + random() * 0.025) / clamp(pow(S.torque / S.mass / f, 0.06), 0.97, 1.03), t0: 0.12 + random() * 0.14 };
    const u = max(0, p.T + (p.st === 'fim' ? p.t : 0) - A.t0) / A.T, k = METROS / 0.5677, d = k * (u - 0.5 * (1 - exp(-2 * u))), w = k / A.T * (1 - exp(-2 * u)); q.a.limite = max(3, w + (d - q.a.m) * 0.9 + 0.8);
  }
  // O carro em que se chegou fica na via das boxes
  arruma(c) { if (!c.wheels || c.boat) return; const v = [[1511, 536], [1511, 543], [1517, 536], [1517, 543]].find(([x, z]) => ![...this.g.vehicles].some(u => u !== c && hypot(u.pos.x - x, u.pos.z - z) < 4)) || [1511, 548]; c.teleport(v[0], this.y + 0.12, v[1], PI); c.ctl.hand = 1; c.ctl.throttle = 0; }
  naPista() { return false; }
  pares() { return []; }
  sobra(v) { this.emp = v; }
  regista(p) {
    const g = this.g, n = this.n, o = this.o, g1 = p.pos === 1, r = p.C.find(c => c.r), T = p.T, tr = r?.fim || r?.vai || 0; this.ganhou = g1; this.T = [T, tr]; if (g1) { if (o.a) n.recebe(o.a * 2, 'Aposta ganha'); this.N.g[o.p.id] = 1; this.N.w++; g.stats.arranques = (g.stats.arranques || 0) + 1; n.m.fama?.muda({ r: 2, c: 0 }, true); if (!this.N.b || T < this.N.b) this.N.b = round(T * 100) / 100; n.avisa('arranque', T, o.a); g.guarda?.(); } return { pos: p.pos, kz: g1 ? o.a : 0, t: g1 ? 'Ganhaste o arranque!' : 'Ficaste atrás', d: `${seg(T)}${tr ? ` contra ${seg(tr)} de ${o.p.nome}` : ''}` };
  }
  mostra(p) {
    const n = this.n, o = this.o, r = p.res, R = this.R, g1 = this.ganhou; let outra = false; n.menu({ titulo: r.t, sub: r.d, vivo: true, voltar: 'Voltar ao encontro', fim: () => { this.outra = outra; n.acaba('acabou'); if (outra) n.daqui(0.1, () => { this.outra = false; this.arranca({ ...o, v: o.v && !o.v.removed ? o.v : null }); }); }, itens: [
      { nome: 'O teu tempo', valor: seg(this.T[0]), activo: g1, fica: true }, { nome: o.p.nome, valor: this.T[1] ? seg(this.T[1]) : 'Não acabou', activo: !g1, fica: true }, { nome: 'De 0 a 100', valor: R.cem ? seg(R.cem) : '—', fica: true }, { nome: 'Velocidade mais alta', valor: `${round(R.top * 3.6)} km/h`, fica: true }, ...(o.a ? [{ nome: 'Aposta', valor: g1 ? `+${fmtKz(o.a)}` : `−${fmtKz(o.a)}`, fica: true }] : []),
      { titulo: p.perfeito ? 'Arranque perfeito' : 'Carrega no acelerador mesmo antes do verde: sais disparado' }, ...(g1 ? [] : [{ nome: 'Pedir a desforra', valor: o.a ? fmtKz(o.a) : 'Pela honra', ok: this.g.player.money >= o.a, faz: () => { outra = true; } }]) ] });
  }
  acabou(p, m) {
    const g = this.g, n = this.n; if (this.prova !== p) return; this.prova = null; g.police.on = this.pol !== false; this.tiraArcos(); const emp = this.emp; this.emp = null; if (this.outra) { if (emp && !emp.removed) { const J = g.player; if (J.car === emp) { const P = this.Pr; J.place(P.cx[0] + 9, g.city.ground(P.cx[0] + 9, P.cz[0]), P.cz[0], 0); } emp.remove(); } return; }
    if (m === 'fim' || g.dying) { if (emp && !emp.removed) { emp.keep = false; emp.abandoned = true; } return; } g.fade(1); n.daqui(0.55, () => { const J = g.player, c = J.car; if (c && c !== emp) { this.arruma(c); g.player.cam.yaw = PI; } else { if (c) J.exit(); J.place(1511.2, this.y + 0.1, 512, PI); if (emp && !emp.removed) emp.remove(); } J.cam.yaw = PI; n.daqui(1.1, () => g.fade(0)); });
  }

  // ---------- A nossa máquina à vista de todos ----------
  mostraMinha(c) {
    const g = this.g, n = this.n, J = g.player, y = this.y; this.N.m = 1; const q = modeloDe(c.kind), sujo = c.mat?.userData?.uDirt?.value ?? 0, nota = round(notaDe(q?.preco || 30000, { vida: c.health / 100 - (c.dents || 0) * 0.03, sujo, mexido: ((c.tune || 1) - 1) * 3 }) * 10) / 10, r = rng(this.dia * 7 + 3), L = this.C.map(o => notaDe(modeloDe(o.p.tipo)?.preco || 1e5, { mexido: 0.3 }) - 0.5 - r() * 1.1), pos = 1 + L.filter(x => x > nota).length, kz = PREMIO[pos - 1] || 300;
    J.preso = true; c.ctl.hand = 1; const t0 = g.time, D = 6.4, a0 = atan2(c.fwd.x, c.fwd.z), look = V(0, 0, 0), f = n.vista = cam => { const u = (g.time - t0) / D; if (u >= 1 || g.menuOpen || g.dying || J.car !== c) { if (n.vista === f) n.vista = null; J.preso = false; J.cam.yaw = a0; return; } const a = a0 + 0.95 - u * 1.9, R0 = c.S.L * 0.5 + 2.9 - u * 0.5; cam.position.set(c.pos.x + sin(a) * R0, y + 0.85 + sin(u * PI) * 0.7, c.pos.z + cos(a) * R0); look.set(c.pos.x, y + 0.62, c.pos.z); cam.lookAt(look); };
    for (const k of ['maqveem', 'maqdanca']) n.m.gente?.mult?.L.find(G => G.id === k)?.reage('aplauso', 6); for (const o of this.C) o.e?.gesto?.(pick([POSE.aplaude, POSE.palmas, POSE.filma]), 5); g.audio.voz?.('claque', c.pos.x, y + 2, c.pos.z);
    n.daqui(D - 0.4, () => { const o = pick(this.C.filter(o => o.e && !o.e.gone)); g.hud.banner(`${pos}.º lugar da noite`, `${nota.toFixed(1).replace('.', ',')} em 10`, pos <= 3 ? 'bom' : ''); n.recebe(kz, pos <= 3 ? 'Máquina da noite' : 'Por teres vindo'); if (pos <= 3) g.audio.success?.(); if (o) g.hud.diz(o.p.nome, sujo > 0.3 ? 'Bonita. Mas lava-a, pela tua saúde!' : pos === 1 ? 'Xé! Hoje ninguém te ganha.' : pos <= 3 ? 'Essa dá gosto ver.' : 'Traz outra amanhã, que há sempre lugar.', 3.4); n.avisa('mostrou', c.kind, pos); g.guarda?.(); });
  }
}
