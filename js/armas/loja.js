// Casa Savana: caça, pesca e segurança. Armas só com licença, e a licença tira-se na carreira de tiro, nas traseiras da loja.
// O que a casa não vende tem o Faísca, no Sambizanga, a qualquer hora e sem licença. A blindagem dos carros é na oficina do Tio Beto (js/hud.js).
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { GB, col } from '../geo.js';
import { clamp, damp, fmtKz } from '../util.js';
import { LISTA, ARMA, MUNICAO, COLETES } from './lista.js';
import { monta, icone, colete } from './modelos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
const DONA = 'Dona Filó', MESTRE = 'Mestre Simões', CONTACTO = 'Faísca', SALA = 'savana', PROVA = 3500, REPETE = 600, TREINO = 400, PASSA = 7, LINHA = 4.4;
const CSS = `#nmenu .sheet.armaria{width:min(980px,100%)}.armaria .corpo{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;align-content:start}.armaria .corpo h3{grid-column:1/-1;margin:8px 0 0;font:400 25px/1 var(--sign);color:#ffc9a6}.armaria .corpo>p{grid-column:1/-1}
.armaria article{display:grid;grid-template-rows:auto auto 1fr auto;gap:6px;background:#0a3040;border-radius:6px;padding:12px 14px}.armaria article canvas{height:74px;width:auto;max-width:100%;object-fit:contain;justify-self:center;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}.armaria article strong{font-size:20px;line-height:1.1}.armaria article p{font-size:16px;line-height:1.25;opacity:.9;margin:0}
.armaria dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;align-items:center;margin:4px 0;font-size:15px}.armaria dt{opacity:.85}.armaria dd{margin:0;height:6px;background:rgba(247,241,227,.18);border-radius:3px;overflow:hidden}.armaria dd i{display:block;height:100%;background:#f1b52a}
.armaria article button{min-height:44px;font-weight:700}.armaria article div{display:grid;gap:6px;align-self:end}
#prova{position:absolute;left:50%;top:86px;transform:translateX(-50%);display:grid;grid-auto-flow:column;gap:18px;font-weight:700;font-size:22px;font-variant-numeric:tabular-nums;color:#f7f1e3;text-shadow:0 2px 4px rgba(0,0,0,.7)}#prova i{font-style:normal;color:#ffc46b}.toque #prova{top:54px;font-size:17px}`;

// ---------- Alvo de disco, com um braço que o levanta e o deita ----------
let GA = null;
const geoAlvo = () => { if (GA) return GA; const g = new GB(), m = new THREE.Matrix4().makeRotationX(Math.PI / 2); g.box(-0.02, 0, -0.02, 0.02, 0.4, 0.02, col('#3a3d40'), null, true); g.m = m.setPosition(0, 0.7, 0); for (const [r, d, c] of [[0.34, 0.012, '#f1e6cf'], [0.25, 0.015, '#17110d'], [0.17, 0.018, '#c8321f'], [0.085, 0.021, '#f0b429']]) g.lathe(0, 0, [[0.0002, 0], [r, 0], [r, 0], [r, d], [r, d], [0.0002, d]], 26, col(c)); g.m = null; return GA = g.build(); };
class Alvo {
  constructor(L, x, z, fila) { this.L = L; this.x = x; this.z = z; this.fila = fila; this.y = 0.78; this.a = this.quer = 0; this.r = 0.34; this.centro = V(); this.n = { x: 0, y: 0, z: 1 }; this.abana = 0; }
  poe(s) { const q = s.mundo(this.x, this.y + 0.7, this.z); this.centro.copy(q); const m = this.m = new THREE.Mesh(geoAlvo(), s.g.M.prop); m.position.set(this.x, this.y, this.z); m.receiveShadow = false; s.grupo.add(m); this.pinta(); }
  pinta() { this.m.rotation.x = -(1 - this.a) * 1.52 + Math.sin(this.abana * 38) * this.abana * 0.16; }
  update(dt) { const a = damp(this.a, this.quer, this.quer ? 13 : 17, dt); if (Math.abs(a - this.a) < 1e-4 && !this.abana) return; this.a = a; this.abana = Math.max(0, this.abana - dt * 1.7); this.pinta(); }
  raio(o, d, max) { if (this.a < 0.75 || !this.quer || d.z > -1e-3) return -1; const t = (this.centro.z + 0.02 - o.z) / d.z; if (t <= 0 || t >= max) return -1; const x = o.x + d.x * t - this.centro.x, y = o.y + d.y * t - this.centro.y; return x * x + y * y < this.r * this.r ? t : -1; }
  acerta(P) { const d = Math.hypot(P.x - this.centro.x, P.y - this.centro.y), k = d < 0.09 ? 10 : d < 0.175 ? 7 : d < 0.255 ? 5 : 3; this.abana = 1; this.L.acertou(this, k, P); }
}

export class Loja {
  constructor(A) {
    const g = this.g = A.g, n = g.n, F = g.city.savana; this.A = A; this.alvos = []; this.meu = null; this.ronda = null; this.rec = 0; this.sabe = 0; this.chumbou = 0; this.ganhou = 0; this.t = 0; this.fe = null; n.estilo('armaria', CSS);
    [[-3.3, -2.6], [0, -3.4], [3.3, -2.6], [-1.7, -7], [1.8, -7.4], [-3.6, -8], [3.7, -11.6], [0.2, -11.9], [-2.6, -11.8]].forEach(([x, z], i) => this.alvos.push(new Alvo(this, x, z, i < 3 ? 0 : i < 6 ? 1 : 2)));
    if (F) { n.interior({ id: SALA, nome: 'Casa Savana', legenda: 'Caça, pesca e segurança', semMissao: true, porta: { x: F.x, z: F.z, y: F.y, yaw: F.yaw, semPolicia: true, quando: () => !g.missions.run, anel: '#b98a3a' }, tam: [11, 27, 3.3], saida: [-2.6, 13.5], cores: { chao: '#7d6a52', parede: '#c9bd9f', tecto: '#d8d2c2' }, pisos: { chao: 'mosaico', parede: 'liso' }, luz: [0.3, 0.28, 0.25], constroi: (k, s) => this.ergue(k, s), entra: s => this.chega(s), saiu: () => this.larga(), update: (s, dt) => this.dentro(s, dt) }); n.marca('savana', { x: F.x, z: F.z, letra: 'S', cor: '#8a6a2f', nome: 'Casa Savana · armas e coletes', longe: 170 }); n.dica({ id: 'savana', grupo: 'Armas', titulo: 'Casa Savana', txt: 'Vende armas a quem tem <b>licença</b>. O exame é lá dentro: sete acertos em dez.', x: F.x, z: F.z, r: 14 }); }
    const c = g.city, q = c.acha?.(612, -640, 1.4, 60, 0.8) || { x: 612, z: -640 }; this.fp = { x: q.x ?? q[0], z: q.z ?? q[1] }; n.lugar({ id: 'faisca', x: this.fp.x, z: this.fp.z, r: 2.6, texto: `Falar com ${CONTACTO}`, quando: () => !!this.fe && !this.fe.gone && this.fe.st !== 'rag' && !g.police.level, faz: () => this.candonga() }); n.marca('faisca', { x: this.fp.x, z: this.fp.z, letra: 'F', cor: '#6a2f4a', nome: 'Faísca · armas sem licença', longe: 260 });
    n.ouve('morto', () => this.larga()); n.ouve('detido', () => this.larga());
  }
  guarda() { return this.sabe || this.rec || this.chumbou || this.ganhou ? [this.sabe, this.rec, this.chumbou, this.ganhou] : undefined; }
  carrega(o) { this.larga(); const q = Array.isArray(o) ? o : []; this.sabe = q[0] ? 1 : 0; /* já se perguntou pelas pesadas */ this.rec = clamp(q[1] | 0, 0, 9999); this.chumbou = q[2] ? 1 : 0; this.ganhou = q[3] ? 1 : 0; }
  // Só para lá da parede das armas é que se pode ter uma na mão
  get naCarreira() { const s = this.g.n.dentro; return s?.id === SALA && this.g.player.pos.z - s.O.z < 7.2; }

  // ---------- A sala ----------
  ergue(k, s) {
    const g = this.g, pau = '#6b4526', pau2 = '#4f3018', M = (id, x, y, z, ry = Math.PI / 2, e = 1.1, rz = 0) => { const m = monta(g, id); if (!m) return; m.position.set(x, y, z); m.rotation.set(0, ry, rz, 'YXZ'); m.scale.setScalar(e); s.grupo.add(m); };
    // Parede das armas, com passagem para a carreira do lado esquerdo de quem entra
    k.caixa(0.75, 0, 7.4, 9.5, 3.3, 0.18, '#b7a988'); k.caixa(-4.7, 2.3, 7.4, 1.6, 1, 0.18, '#b7a988', { solido: false }); k.caixa(1.1, 0.95, 7.52, 6.4, 1.75, 0.05, pau, { solido: false, tipo: 'madeira' }); for (const y of [1.3, 1.78, 2.26]) k.caixa(1.1, y, 7.56, 6.2, 0.03, 0.05, pau2, { solido: false });
    M('pacaca', -0.9, 2.36, 7.62); M('namibe', 1.5, 2.36, 7.62); M('quissama', 3.4, 2.36, 7.62); M('bengo', -1.5, 1.9, 7.62); M('cunene', -0.7, 1.9, 7.62); M('marimbondo', 0.3, 1.9, 7.62); M('pacaca', 2.1, 1.9, 7.62); M('catana', -1.1, 1.4, 7.62, 0, 1, -Math.PI / 2); M('cassetete', 0.4, 1.4, 7.62, 0, 1, -Math.PI / 2); M('chave', 1.9, 1.4, 7.62, 0, 1, -Math.PI / 2); k.texto('SÓ COM LICENÇA', 3.1, 1.46, 7.56, 0, 0.16, '#f3e6c8');
    // Balcão com vitrina
    k.caixa(1.1, 0, 9.7, 6.2, 0.94, 0.62, pau, { tipo: 'madeira' }); k.caixa(1.1, 0.94, 9.7, 6.3, 0.05, 0.7, pau2, { tipo: 'madeira', brilho: 0.4 }); k.neon(1.1, 0.8, 10.02, 5.8, 0.02, 0.02, '#ffe2b0', 1.6); k.caixa(-1.1, 0.99, 9.66, 0.34, 0.22, 0.26, '#2a2d31', { solido: false }); for (let i = 0; i < 5; i++) k.caixa(1.9 + (i % 3) * 0.2, 0.99 + (i > 2 ? 0.09 : 0), 9.6 + (i % 2) * 0.02, 0.17, 0.085, 0.12, ['#8a3a22', '#2f5a3f', '#b98a3a'][i % 3], { solido: false });
    // Canas de pesca, remos, coletes e estantes
    k.caixa(5.3, 0.2, 11.4, 0.1, 0.06, 2.6, pau2, { solido: false }); for (let i = 0; i < 7; i++) { const z = 10.3 + i * 0.36; k.gb.tube([[5.28, 0.26, z], [5.2, 1.3, z], [5.12, 2.75, z + 0.05]], [0.02, 0.012, 0.004], 5, k.cor(['#27303a', '#7a2a1c', '#2f5a3f'][i % 3]), [0, 0.3, 0, 0]); k.cilindro(5.22, 0.75, z, 0.035, 0.05, '#c9c2ae', { solido: false }); }
    for (let i = 0; i < 2; i++) { const x = 3.4 + i * 1.05, z = 12.7; k.cilindro(x, 0, z, 0.2, 0.04, '#2a2d31', { solido: false }); k.cilindro(x, 0, z, 0.02, 1.5, '#8f9296', { solido: false }); k.malha(colete(i + 2), g.M.prop, x, 1.32, z, Math.PI).scale.setScalar(1.12); } k.solido(3.9, 0, 12.7, 1.7, 1.5, 0.5); k.texto('COLETES', 3.9, 2.1, 13.4, Math.PI, 0.24, '#3a2a1c');
    for (let y = 0; y < 4; y++) { k.caixa(-5.2, 0.35 + y * 0.6, 10.6, 0.5, 0.04, 3.4, pau2, { solido: false, tipo: 'madeira' }); for (let i = 0; i < 9; i++) k.caixa(-5.22, 0.39 + y * 0.6, 9.15 + i * 0.36, 0.3, 0.16 + ((i * 7 + y * 3) % 4) * 0.06, 0.26, ['#8a3a22', '#2f5a3f', '#b98a3a', '#d8cdb0', '#2f4a5f'][(i * 3 + y) % 5], { solido: false }); } k.solido(-5.2, 0, 10.6, 0.5, 2.3, 3.4);
    k.texto('CASA SAVANA', 1.1, 2.86, 7.52, 0, 0.42, '#7a2a1c'); k.texto('CARREIRA DE TIRO', -4.7, 2.5, 7.52, 0, 0.15, '#7a2a1c'); k.caixa(-1.4, 0.004, 11.6, 2.6, 0.012, 2.2, '#7a2a1c', { solido: false, tipo: 'alcatifa' });
    // Carreira: bancada, divisórias, fundo de sacos de areia
    k.caixa(0, 0, 3.4, 11, 1.02, 0.34, pau, { tipo: 'madeira' }); k.caixa(0, 1.02, 3.4, 11, 0.05, 0.44, pau2, { tipo: 'madeira' }); for (const x of [-1.85, 1.85]) k.caixa(x, 0, 3.62, 0.05, 2.1, 0.9, '#cfc6b0'); for (const x of [-3.7, 0, 3.7]) { k.caixa(x, 0.004, -5, 2.6, 0.006, 16, '#6a5a45', { solido: false }); k.texto(String(Math.round((x + 3.7) / 3.7) + 1), x, 2.85, 3.2, 0, 0.3, '#f3e6c8', '#4f3018'); }
    for (let r = 0; r < 6; r++) for (let i = 0; i < 14; i++) { const x = -5.1 + i * 0.79 + (r % 2) * 0.3; if (x > 5.3) continue; k.gb.sphere(x, 0.2 + r * 0.4, -13 + r * 0.03, 0.42, 0.23, 0.3, k.cor(['#a08a63', '#96805a', '#a99470'][(i * 5 + r) % 3]), [0, 0, 0, 0], 8, 5); } k.solido(0, 0, -13, 11, 3.3, 0.7); for (const x of [-5.44, 5.44]) k.caixa(x, 0, -5, 0.1, 3.3, 16, '#8f8672', { solido: false, tipo: 'bloco' });
    for (const a of this.alvos) { k.caixa(a.x, 0, a.z, 0.3, 0.76, 0.16, '#3a3d40', { solido: false }); a.poe(s); } k.quadro(-5.4, 1.75, 5.6, Math.PI / 2, 1.2, 0.9, (c, W, H) => { c.fillStyle = '#f3ecd8'; c.fillRect(0, 0, W, H); c.fillStyle = '#7a2a1c'; c.font = `400 ${H * 0.13}px "Lilita One","Arial Black",sans-serif`; c.fillText('REGRAS DA CASA', W * 0.07, H * 0.17); c.fillStyle = '#2a211a'; c.font = `600 ${H * 0.085}px Arial`; ['Arma sempre virada para os alvos.', 'Dedo fora do gatilho até disparar.', 'Ninguém passa a bancada.', 'O Mestre manda parar, pára-se.'].forEach((t, i) => c.fillText((i + 1) + '. ' + t, W * 0.07, H * (0.36 + i * 0.16), W * 0.88)); });
    k.foco(0.8, 2.9, 10.6, 8, [1, 0.86, 0.66], 1.05); k.foco(-3, 2.9, 11.6, 6, [1, 0.88, 0.7], 0.7); k.foco(0, 2.9, 5.2, 6.5, [1, 0.92, 0.8], 0.9); k.foco(0, 2.8, -2.5, 8, [1, 0.95, 0.86], 1); k.foco(0, 2.8, -7.4, 8, [1, 0.95, 0.86], 1); k.foco(0, 2.8, -11.4, 8, [1, 0.95, 0.86], 1.15);
    k.pessoa({ x: 1, z: 8.7, yaw: 0, look: 'kotab', nome: DONA, r: 2.7, texto: `Falar com a ${DONA}`, olha: true, faz: e => this.balcao(e) }); k.pessoa({ x: 4.3, z: 5.9, yaw: -2.4, look: 'kotaj', nome: MESTRE, r: 2.5, texto: `Falar com o ${MESTRE}`, olha: true, quando: undefined, faz: e => this.mestre(e) });
  }
  chega() { for (const a of this.alvos) { this.A.B.alvos.add(a); a.quer = 0; a.vT = 0; } }
  larga() { this.fimRonda('saiu'); this.devolve(); for (const a of this.alvos) this.A.B.alvos.delete(a); }
  dentro(s, dt) {
    const g = this.g, R = this.ronda, na = this.naCarreira; for (const a of this.alvos) { a.update(dt); if (!R) { if (a.vT > 0 && (a.vT -= dt) <= 0) a.quer = 1; if (na && !a.quer && !(a.vT > 0) && a.fila !== 1) a.quer = 1; else if (!na) a.quer = 0; } } if (na && !this.dito) { this.dito = true; g.n.ensina('armaFogo'); } if (R) this.corre(R, dt);
  }

  // ---------- Rondas de tiro ----------
  // tipo 'prova': dez alvos, um de cada vez, um tiro para cada; 'treino': 45 segundos, a somar pontos
  comeca(tipo, id, tiros) {
    const g = this.g, n = g.n, s = n.dentro; if (!s || !n.comeca('tiro', m => this.fimRonda(m))) return false; this.empresta(id, tiros); const pl = g.player, q = s.mundo(0, 0.06, LINHA); pl.place(q.x, q.y, q.z, Math.PI); pl.cam.t = null; pl.cam.yaw = Math.PI; pl.cam.pitch = 0.05; for (const a of this.alvos) { a.quer = 0; a.vT = 0; } const fil = i => this.alvos.filter(a => a.fila === i), L = tipo === 'prova' ? [0, 0, 0, 1, 1, 1, 2, 1, 2, 2].map((f, i) => fil(f)[(i * 2 + 1) % 3]) : null;
    this.ronda = { tipo, L, i: 0, ok: 0, pts: 0, t: -3.2, prox: 0, k: g.input.touch.on ? 1.45 : 1, tot: L ? L.length : 0 }; if (!this.eP) { this.eP = el('div'); this.eP.id = 'prova'; document.querySelector('#hud')?.append(this.eP); } this.eP.hidden = false; this.placar(); g.hud.toast(tipo === 'prova' ? 'Dez alvos, dez tiros. Prepara-te.' : 'Quarenta e cinco segundos. O amarelo vale dez.'); return true;
  }
  placar() { const R = this.ronda, e = this.eP; if (!e || !R) return; e.textContent = ''; if (R.tipo === 'prova') e.append(el('span', '', `Alvo ${Math.min(R.i, R.tot)} de ${R.tot}`), el('i', '', `Acertos ${R.ok}`)); else e.append(el('span', '', `${Math.max(0, Math.ceil(45 - Math.max(0, R.t)))} s`), el('i', '', `${R.pts} pontos`)); }
  corre(R, dt) {
    const g = this.g, t0 = R.t; R.t += dt; if (R.t < 0) { if (Math.ceil(-t0) !== Math.ceil(-R.t)) g.audio.tone?.(620, 620, 0.09, 0.12, 'triangle'); return; } if (t0 < 0) g.audio.tone?.(940, 940, 0.22, 0.14, 'triangle');
    if (R.tipo === 'prova') { if (R.alvo) { if (!R.alvo.quer || R.t > R.ate) { R.alvo.quer = 0; R.alvo = null; R.prox = R.t + 0.75; if (R.i >= R.tot) R.prox = R.t + 1; } } else if (R.t > R.prox) { if (R.i >= R.tot) { this.g.n.acaba('fim'); return; } const a = R.alvo = R.L[R.i++]; a.quer = 1; R.ate = R.t + (a.fila === 0 ? 2.8 : a.fila === 1 ? 3.1 : 3.5) * R.k; g.audio.burst?.(0.06, 900, 300, 0.14, 'bandpass'); this.placar(); } return; }
    if (R.t > 45) { this.g.n.acaba('fim'); return; } if ((t0 | 0) !== (R.t | 0)) this.placar(); let n = 0; for (const a of this.alvos) if (a.quer) { if (R.t > a.ate) a.quer = 0; else n++; } if (n < 2 && R.t > R.prox) { const L = this.alvos.filter(a => !a.quer && a.a < 0.1), a = pick(L); if (a) { a.quer = 1; a.ate = R.t + rnd(2, 2.9) * R.k; R.prox = R.t + rnd(0.25, 0.7); } }
  }
  acertou(a, k, P) {
    const g = this.g, R = this.ronda; g.audio.tone?.(1500 + k * 60, 1100, 0.16, 0.11, 'triangle', 0); this.A.acertou(k === 10); if (!R) { a.quer = 0; a.vT = 1.1; return; } if (!a.quer || R.t < 0) return; a.quer = 0; R.ok++; const f = a.fila === 0 ? 1 : a.fila === 1 ? 1.5 : 2; R.pts += Math.round(k * f); this.placar();
  }
  fimRonda(motivo) {
    const g = this.g, n = g.n, R = this.ronda; if (!R) return; this.ronda = null; if (this.eP) this.eP.hidden = true; for (const a of this.alvos) { a.quer = 0; a.vT = 2; } n.daqui(motivo === 'fim' ? 0.6 : 0, () => this.devolve()); if (motivo !== 'fim') return; const e = n.dentro?.gente.find(q => q.dono?.nome === MESTRE), fala = t => n.conversa(MESTRE, t, null, { corpo: e, livre: true });
    if (R.tipo === 'prova') { if (R.ok >= PASSA) { this.A.lic = 1; this.chumbou = 0; (g.stats.licenca = 1); g.audio.success(); g.hud.banner('Licença de porte de arma', `${R.ok} acertos em ${R.tot}`, 'bom'); fala('Mão firme e cabeça fria. Aqui tens a licença.'); n.avisa('licenca', 1); g.save(); } else { this.chumbou = 1; g.audio.fail(); fala(`${R.ok} em ${R.tot}. Chumbaste. Repetir são ${fmtKz(REPETE)}. Respira antes de cada tiro.`); } return; }
    const novo = R.pts > this.rec; if (novo) this.rec = R.pts; g.hud.banner(`${R.pts} pontos`, novo ? 'O teu melhor na Casa Savana' : `O teu melhor é ${this.rec}`, novo ? 'bom' : ''); if (R.pts >= 150 && !this.ganhou) { this.ganhou = 1; n.recebe?.(3000, 'Prémio da casa'); fala('Cento e cinquenta! Toma o prémio da casa.'); } g.save();
  }
  empresta(id, tiros) { const A = this.A, a = ARMA[id]; if (!this.meu) this.meu = { inv: A.inv, mag: A.mag, mun: A.mun, ult: A.ult }; A.escolhe('maos', 1); const m = Math.min(a.pente, tiros); A.inv = { maos: 1, [id]: 1 }; A.mag = { [id]: m }; A.mun = Object.fromEntries(Object.keys(MUNICAO).map(k => [k, 0])); A.mun[a.mun] = tiros - m; A.escolhe(id, 1); A.pinta(true); }
  devolve() { const m = this.meu, A = this.A; if (!m) return; this.meu = null; A.escolhe('maos', 1); Object.assign(A, m); A.pinta(true); }
  async mestre(e) {
    const g = this.g, n = g.n, A = this.A; if (this.ronda) return; const k = this.chumbou ? REPETE : PROVA, minhas = LISTA.filter(a => a.mun && A.inv[a.id]); const r = await n.conversa(MESTRE, A.lic ? pick(['Vieste treinar? A mão esquece depressa.', 'Então, essa pontaria?', 'A carreira está livre.']) : ['Aqui ninguém leva arma sem dar provas.', 'Dez alvos, dez tiros. Sete acertos e a licença é tua.'], [!A.lic && { t: `Fazer a prova · ${fmtKz(k)}`, v: 'prova', ok: n.tem(k) }, { t: `Treinar com pistola · ${fmtKz(TREINO)}`, v: 'bengo', ok: n.tem(TREINO) }, { t: `Treinar com caçadeira · ${fmtKz(TREINO)}`, v: 'pacaca', ok: n.tem(TREINO) }, minhas.length && { t: 'Atirar com o que é meu', v: 'meu' }, { t: 'Agora não', v: 0 }].filter(Boolean), { corpo: e });
    if (r === 'prova') { if (n.paga(k, 'Prova de tiro')) { A.dito = 1; this.comeca('prova', 'bengo', 10); } } else if (r === 'bengo' || r === 'pacaca') { if (n.paga(TREINO, 'Carreira de tiro')) this.comeca('treino', r, r === 'bengo' ? 120 : 48); } else if (r === 'meu') { g.hud.toast('Os alvos estão de pé. Gastas da tua munição.'); A.escolhe(minhas[0].id); }
  }

  // ---------- Balcão e candonga ----------
  async balcao(e) {
    const g = this.g, n = g.n, A = this.A, h = g.sky.hour, oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; const r = await n.conversa(DONA, A.lic ? pick([`${oi}! O que vai ser hoje?`, 'Entre, entre. Chegou material novo.', `${oi}. Colete ou munição?`]) : [`${oi}. Canas, coletes, catanas: é escolher.`, 'Armas de fogo, só com licença. Fala com o Mestre Simões.'], [{ t: 'Ver o que há', v: 1 }, !this.sabe && { t: 'E coisas mais pesadas?', v: 2 }, { t: 'Só estou a ver', v: 0 }].filter(Boolean), { corpo: e });
    if (r === 1) this.montra({ titulo: 'Casa Savana', sub: () => A.lic ? 'Com licença, está tudo à venda' : 'Sem licença só levas o que não dispara', L: LISTA.filter(a => a.preco && !a.noite), mun: ['curta', 'grossa', 'cartucho'], col: [1, 2] }); else if (r === 2) { const t = await n.conversa(DONA, ['Isso não se vende, e eu não ouvi a pergunta.', 'Dizem que no Sambizanga há quem atenda por Faísca.'], null, { corpo: e }); if (t) { this.sabe = 1; g.hud.toast('O Faísca está no mapa: é um olho, no Sambizanga', 'bom'); g.save(); } }
  }
  async candonga() {
    const g = this.g, n = g.n, e = this.fe; const r = await n.conversa(CONTACTO, pick([['Fala baixo.', 'Mostra o kumbu primeiro.'], ['Tu não me conheces, eu não te conheço.', 'O que é que precisas?'], ['Rápido, que a patrulha passa daqui a pouco.']]), [{ t: 'Ver as armas', v: 1 }, n.m.roubos && { t: 'Preciso de ferramentas', v: 2 }, { t: 'Enganei-me', v: 0 }].filter(Boolean), { corpo: e }); if (r === 2) { await n.m.roubos.loja(['gazua', 'pe', 'berbequim', 'carga'], 'Da mala do carro', 'Ferramentas de quem trabalha à noite'); return; } if (r !== 1) return; this.comprou = 0;
    const h = this.montra({ titulo: 'Da mala do carro', sub: 'Sem licença, sem papel e sem troca', L: LISTA.filter(a => a.mun || a.noite), mun: ['curta', 'grossa', 'cartucho', 'longa'], col: [2, 3], caro: 1.3, livre: true }); await h.espera; if (!this.comprou) return; if (Math.random() < 0.16 && g.time > (this.rusgaT || 0)) { this.rusgaT = g.time + 900; g.vida?.fala?.diz?.(e, 'Polícia! Foge!', 2.4); n.daqui(0.6, () => g.police.crime(0.55, 'Compra de armas na candonga', true)); } else g.vida?.fala?.diz?.(e, pick(['Nunca me viste.', 'Vai pela sombra.', 'Boa noite e juízo.']), 2.4);
  }
  // Painel com o desenho de cada coisa. livre: não pede licença; caro: quanto se paga a mais por isso
  montra({ titulo, sub, L, mun, col: cs, caro = 1, livre }) {
    const g = this.g, n = g.n, A = this.A, pr = a => n.preco('arma', Math.round(a.preco * (a.noite ? 1 : caro) / 50) * 50), bot = (t, p, ok, f) => { const b = el('button', '', t); b.disabled = !ok || g.player.money < p; b.onclick = () => { if (!n.paga(p)) return; this.comprou = 1; f(); g.audio.tiro('recarga', g.player.pos.x, g.player.pos.y + 1, g.player.pos.z); n.avisa('comprou', 'arma', p); g.save(); this.hm?.refaz(); }; return b; };
    const cartao = (id, nome, desc, barras, ...B) => { const c = el('article'), t = el('div'); t.style.alignSelf = 'start'; t.append(el('strong', '', nome), el('p', '', desc)); const d = el('dl'); for (const [k, v] of barras) { const x = el('dd'), i = el('i'); i.style.width = clamp(v, 0.04, 1) * 100 + '%'; x.append(i); d.append(el('dt', '', k), x); } const F = el('div'); F.append(...B.filter(Boolean)); c.append(this.copia(id), t, d, F); return c; };
    return this.hm = n.painel({ titulo, sub, classe: 'armaria', constroi: c => {
      const seccao = (t, F) => { if (F.length) c.append(el('h3', '', t), ...F); };
      seccao('Armas de fogo', L.filter(a => a.mun).map(a => { const tem = !!A.inv[a.id], falta = !livre && a.lic && !A.lic, p = pr(a); return cartao(a.id, a.nome, a.desc, [['Força', a.dano * (a.bagos || 1) / 96], ['Ritmo', 0.09 / a.cad + 0.05], ['Alcance', a.alcance / 260], ['Pente', a.pente / 30]], bot(tem ? 'Já tens uma' : falta ? 'Precisa de licença' : `Comprar · ${fmtKz(p)}`, p, !tem && !falta, () => { A.da(a.id, a.pente * 2); }));
      }));
      seccao('Munição', mun.map(t => { const m = MUNICAO[t], a = LISTA.find(q => q.mun === t && A.inv[q.id]) || LISTA.find(q => q.mun === t), p = Math.round(m.preco * caro / 50) * 50, falta = !livre && !A.lic; return cartao(a.id, m.nome, `Para ${LISTA.filter(q => q.mun === t).map(q => q.nome).join(' e ')}. Levas ${A.mun[t]}.`, [['Levas', A.mun[t] / Math.max(...LISTA.filter(q => q.mun === t).map(q => q.max))]], bot(falta ? 'Precisa de licença' : `+${m.lote} · ${fmtKz(p)}`, p, !falta && A.mun[t] < Math.max(...LISTA.filter(q => q.mun === t).map(q => q.max)), () => A.da(t)));
      }));
      seccao('Coletes', cs.map(i => { const q = COLETES[i], tem = A.col.n === i && A.col.v >= q.aguenta - 1, p = Math.round(q.preco * caro / 100) * 100; return cartao('colete' + i, q.nome, q.desc, [['Aguenta', q.aguenta / 100]], bot(tem ? 'Já o tens vestido' : `Vestir · ${fmtKz(p)}`, p, !tem, () => A.poeColete(i))); }));
      seccao('Sem fogo', L.filter(a => !a.mun).map(a => { const q = a.tipo === 'atira' ? (a.id === 'petardo' ? 3 : 1) : 0, tem = q ? A.conta(a.id) >= a.max : !!A.inv[a.id], p = pr(a) * (q || 1); return cartao(a.id, a.nome, a.desc, a.corpo ? [['Força', a.corpo.dano / 2.2], ['Alcance', a.corpo.alcance / 0.5]] : [['Levas', A.conta(a.id) / a.max]], bot(tem ? (q ? 'Não levas mais' : 'Já tens') : `${q > 1 ? q + ' unidades' : 'Comprar'} · ${fmtKz(p)}`, p, !tem, () => A.da(a.id, q || undefined))); }));
    }, fim: () => { this.hm = null; } });
  }
  copia(id) { const o = icone(id), c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d')?.drawImage(o, 0, 0); return c; }

  // ---------- O contacto aparece quando alguém chega perto ----------
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.5; const g = this.g, P = g.player.pos, d = Math.hypot(P.x - this.fp.x, P.z - this.fp.z), ha = this.fe && !this.fe.gone; if (ha) { if (d > 130) { g.peds.remove(this.fe); this.fe = null; } return; } this.fe = null; if (d > 95 || g.n.dentro || g.missions.run) return;
    const y = g.city.ground(this.fp.x, this.fp.z), e = g.peds.spawn({ pos: V(this.fp.x, y, this.fp.z), look: 'noite2', set: { keep: true, friend: true, st: 'idle' } }); if (e) { e.yaw = Math.atan2(P.x - this.fp.x, P.z - this.fp.z); e.face = true; this.fe = e; }
  }
}
