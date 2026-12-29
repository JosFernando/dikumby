// Uma partida de futebol, do apito ao resultado: liga as contas de motor.js a quem joga (manípulo, chuto, passe, carrinho), aos bonecos,
// à câmara de lado, ao placar e aos sons. No campo x é para os lados e z ao comprido; r (1 ou −1) diz de que lado fica a câmara.
import * as THREE from 'three';
import { Motor, GOL, quantos } from './motor.js';
import { Boneco, EQUIPAS, Relato, arbitro, balanco, bancada, camisola, malta, minhaCamisola, nomes, redes } from './gente.js';
import { temMalha } from '../people.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { veste } from '../icones.js';
import { el } from '../nucleo.js';
import { clamp, damp, lerp } from '../util.js';
const { abs, min, max, hypot, sin, cos, atan2, sign, PI, ceil, floor, round, random } = Math, CARGA = 0.75;
const CSS = `#bola{position:absolute;left:22px;top:16px;display:grid;grid-template-columns:repeat(5,auto);align-items:center;justify-content:start;gap:0 9px;padding:7px 14px 8px;border-radius:6px;background:rgba(14,20,24,.76);color:#f7f1e3;font:700 18px/1.15 var(--ui);font-variant-numeric:tabular-nums}
#bola>i{width:6px;height:25px;border-radius:2px}#bola>b{font-size:27px;letter-spacing:.5px;padding:0 3px}#bola>small{grid-column:1/-1;font:600 14px/1.3 var(--ui);margin-top:3px;opacity:.88;white-space:nowrap}#bola>small em{font-style:normal;color:#ffd08a}
#bola>p{grid-column:1/-1;display:flex;justify-content:space-between;gap:18px;margin:6px 0 0}#bola>p span{display:flex;gap:4px}#bola>p u{width:11px;height:11px;border-radius:50%;border:1.5px solid rgba(247,241,227,.6)}#bola>p u.sim{background:#6fe0a0;border-color:#6fe0a0}#bola>p u.nao{background:#e2563c;border-color:#e2563c}
#hud:has(#bola) #mostrador:not(.aberto){opacity:0}
#bolaF{position:absolute;left:50%;bottom:8.5%;width:min(230px,40vw);height:11px;transform:translateX(-50%);border-radius:6px;background:rgba(14,20,24,.66);box-shadow:0 0 0 1.5px rgba(247,241,227,.35);overflow:hidden}#bolaF u{display:block;height:100%;width:0;background:linear-gradient(90deg,#6fe0a0,#ffd08a 70%,#e2563c)}
#bolaM{display:none}.toque #bolaM{display:block;position:absolute;right:calc(14px + var(--sr));bottom:calc(14px + var(--sb));width:0;height:0}#bolaM button{position:absolute;right:calc(var(--u)*var(--x));bottom:calc(var(--u)*var(--y));width:calc(var(--u)*var(--t));height:calc(var(--u)*var(--t));min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;pointer-events:auto;touch-action:none;color:#f7f1e3;border:1.5px solid rgba(247,241,227,.4);background:rgba(14,20,24,.55)}
#bolaM [data-k=M0]{--x:0;--y:0;--t:92;background:rgba(217,83,30,.7);border-color:rgba(255,214,186,.5)}#bolaM [data-k=KeyE]{--x:104;--y:8;--t:76}#bolaM button>.ic{width:42%;height:42%;margin-bottom:26%}#bolaM button::after{content:attr(aria-label);position:absolute;bottom:20%;font:800 calc(var(--u)*13)/1 var(--ui)}#bolaM button.on{background:#f7f1e3;color:#1a2226}
.esquerdino #bolaM{right:auto;left:calc(14px + var(--sl))}.esquerdino #bolaM button{right:auto;left:calc(var(--u)*var(--x))}
body.bola #touch .mao.pe,body.bola #touch .so-cao{display:none!important}
.toque #bola{left:var(--lx);top:var(--ly);padding:4px 10px 5px;font-size:14px;gap:0 7px;border-radius:9px}.toque #bola>b{font-size:20px}.toque #bola>i{height:18px;width:5px}.toque #bola>small{font-size:12px;margin-top:1px}.cena #bola,.menu #bola{visibility:hidden}`;
// O que o placar diz por baixo do resultado quando o jogo pára
const PARADA = { lancamento: 'Lançamento', canto: 'Canto', baliza: 'Pontapé de baliza', falta: 'Falta', penalti: 'Penálti' };

// O corpo de quem joga: as mesmas poses, por cima do que ele já faz a andar
class Meu {
  constructor(g) { this.g = g; this.k = this.q = 0; this.w = this.ct = this.ht = 0; this.f = b => { if (this.w > 0.01) noCorpo(b, this.k, this.w, g.time, 0.3); if (this.ct > 0) balanco(b, 1 - this.ct / 0.34, this.cf); if (this.ht > 0) { const u = 1 - this.ht / 0.5; b.root.position.y += 0.4 * sin(u * PI); b.bones[4].rotation.x -= 0.5 * sin(u * 2 * PI); } }; }
  chuta(f) { this.ct = 0.34; this.cf = f; }
  cabeceia() { this.ht = 0.5; }
  passa(dt) { if (this.ct > 0) this.ct -= dt; if (this.ht > 0) this.ht -= dt; if (this.k !== this.q) { this.w = damp(this.w, 0, 18, dt); if (this.w < 0.2 || !this.k) this.k = this.q; } else if (this.k) this.w = min(1, damp(this.w, 1.02, 14, dt)); const p = this.g.player, f = this.w > 0.01 || this.ct > 0 || this.ht > 0 ? this.f : null; if (p.aposPose !== f && (f || p.aposPose === this.f)) p.aposPose = f; }
}

export class Jogo {
  // q: o campo (de js/mod/futebol.js); o: { rival: chave de EQUIPAS, nv: 0–2, taca: 0–2 ou −1, dura: segundos de cada parte, nome: o da equipa de quem joga }
  constructor(L, q, o) { this.L = L; this.g = L.g; this.n = L.g.n; this.q = q; this.o = o; this.r = q.r || 1; this.E0 = { ...EQUIPAS.minha, nome: o.nome || EQUIPAS.minha.nome }; this.E1 = EQUIPAS[o.rival]; this.st = 'poe'; this.t = 0; this.B = []; this.E = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, wx: 0, wz: 0, carrega: false, forca: 0 }; this.meus = 0; this.cg = 0; this.linha = ''; this.linhaT = 0; this.cp = new THREE.Vector3(); this.ca = new THREE.Vector3(); this.fov = 45; this.corta = true; this.rel = new Relato(this.g); this.v1 = new THREE.Vector3(); }
  comeca() { const g = this.g, p = g.player; if (!this.n.comeca('futebol', m => this.fecha(m))) return false; g.missions.endTaxi?.(); p.preso = true; g.fade(1); this.n.estilo('bola', CSS); this.roupa = minhaCamisola(this.n, EQUIPAS.minha); this.nn = quantos(this.q.L); this.looks = [this.E0, this.E1].map((E, t) => Array.from({ length: this.nn }, (_, k) => camisola(E, k, t))); this.looks[0][this.nn - 1] = this.roupa.look; this.lJ = arbitro(); this.modo0 = p.cam.mode; this.trava0 = p.cam.trava; return true; }

  // ---------- Contas de lugar ----------
  sitio(x, z) { return { x: this.q.x + this.r * x, z: this.q.z + this.r * z }; }
  chao(x, z) { return this.q.liso ? this.q.y : this.g.city.ground(x, z); }
  // Para que lado aponta, no mundo, um ângulo do campo
  mundo(a) { return this.r < 0 ? a + PI : a; }

  // ---------- Pôr tudo em campo ----------
  poe() {
    const g = this.g, n = this.n, p = g.player, q = this.q, o = this.o, N = nomes(this.nn), D = [[-0.12, 5.2, 0.42, 0.32, 0.6, 0.3], [0, 5.6, 0.55, 0.25, 0.8, 0.42], [0.12, 5.9, 0.75, 0.2, 1, 0.55]][o.nv]; n.m.armas?.escolhe?.('maos', 1); p.cam.mode = 0; p.vestir(0, this.roupa.look); p.traje = this.roupa.av;
    this.M = new Motor({ B: q.B, L: q.L, solo: q.solo, dura: o.dura || 120, decide: o.taca >= 0, equipas: [{ ...this.E0, adivinha: 0.45, duro: 0.6 }, { nome: this.E1.nome, hab: clamp(this.E1.hab + D[0], 0.2, 0.95), vel: D[1], garra: D[2], reac: D[3], duro: D[4], adivinha: D[5] }], avisa: (k, d) => this.ev(k, d) }); const M = this.M;
    for (const w of M.P) { w.nome = w.hum ? n.nome() : N[w.t][w.k]; if (w.hum) continue; const b = new Boneco(g, w, this.looks[w.t][w.k], 0.97 + ((w.i * 7) % 5) * 0.016); w.bo = b; this.B.push(b); } this.meu = new Meu(g); M.eu.bo = this.meu;
    /* quem apita: anda atrás da jogada */ const J = this.J = { t: 2, x: -5, z: -4, vx: 0, vz: 0, yaw: 0, sp: 0, st: 'livre' }; J.bo = new Boneco(g, J, this.lJ, 1); this.B.push(J.bo);
    const C = this.O = new THREE.Group(), Y = q.y, disco = (a, b, c, op) => { const m = new THREE.Mesh(a ? new THREE.RingGeometry(a, b, 30) : new THREE.CircleGeometry(b, 18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -PI / 2; m.renderOrder = 3; C.add(m); return m; }; this.b = n.m.gente.mult.bola(); this.kb = g.tel ? 1.5 : 1.25; this.b.scale.setScalar(this.kb); this.somb = disco(0, 0.17, '#000000', 0.45); this.anel = disco(0.44, 0.56, '#ffffff', 0.9); this.anelP = disco(0.5, 0.56, '#ffd08a', 0.75); this.mira = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide })); this.mira.visible = false; this.mira.renderOrder = 6; C.add(this.mira); C.add(redes(q, (x, z) => this.sitio(x, z))); g.scene.add(C);
    const Q = g.Q.peds; if (q.id === 'onze') this.banc = bancada(g, q, g.tel || Q < 13 ? 200 : Q < 25 ? 380 : 640); this.povo = malta(g, q, (x, z) => this.sitio(x, z), 1, g.tel || Q < 13 ? 12 : Q < 25 ? 20 : 30); this.limpaCampo(); this.paz = n.m.combate?.semLutas?.({ x: q.x, z: q.z, r: q.L + 12, motivo: 'Dentro do campo, só com a bola' });
    this.monta(); document.body.classList.add('bola'); this.poeEu(); this.st = 'joga'; this.t = 0; this.corta = true; n.vista = (c, dt) => this.olho(c, dt); g.fade(0); { const h = document.querySelector('#hint'); if (h) h.hidden = true; } g.hud.banner(`${this.E0.nome} – ${this.E1.nome}`, `${q.nome}${o.taca >= 0 ? ` · ${['Quartos de final', 'Meia-final', 'Final'][o.taca]}` : ''}`); this.dicaT = 4.4;
  }
  // Quem andava a passear lá dentro sai do campo
  limpaCampo() { const g = this.g, q = this.q; for (const e of [...g.peds.list]) if (abs(e.pos.x - q.x) < q.B + 1.6 && abs(e.pos.z - q.z) < q.L + 1.6 && abs(e.pos.y - q.y) < 4 && !e.meu && !e.sombra && !e.friend && !e.roda && !e.officer) g.peds.remove(e); }
  // Quem joga vai para o sítio onde as contas o puseram
  poeEu(x, z, a) { const p = this.g.player, e = this.M.eu; if (x === undefined) { x = e.x; z = e.z; a = this.M.fase === 'penaltis' ? 0 : e.yaw; } const w = this.sitio(x, z), pe = p.cam.pitch; p.place(w.x, this.chao(w.x, w.z) + 0.03, w.z, this.mundo(a)); p.cam.pitch = pe; this.E.x = e.x = x; this.E.z = e.z = z; this.E.vx = this.E.vz = 0; }

  // ---------- O placar e os botões ----------
  monta() {
    const H = document.querySelector('#hud'), c = this.caixa = el('div'), chapa = k => { const i = el('i'); i.style.background = k; return i; }; c.id = 'bola'; this.gE = el('b', '', '0–0'); this.sm = el('small'); this.pt = el('p'); this.pt.hidden = true; c.append(chapa(this.E0.cor), el('span', '', this.E0.sigla), this.gE, el('span', '', this.E1.sigla), chapa(this.E1.cor), this.sm, this.pt); this.fE = el('div'); this.fE.id = 'bolaF'; this.fE.hidden = true; this.fU = el('u'); this.fE.append(this.fU); const m = this.bt = el('div'); m.id = 'bolaM'; const b = (k, i, t) => { const x = el('button'); x.type = 'button'; x.dataset.k = k; veste(x, i, t); m.append(x); return x; }; this.bC = b('M0', 'pontape', 'Chutar'); this.bP = b('KeyE', 'seta', 'Passar'); H?.append(c, this.fE, m);
  }
  placar() {
    const M = this.M, g = this.g; let a = `${M.golos[0]}–${M.golos[1]}`; if (this.gE.textContent !== a) this.gE.textContent = a; const T = g.time < this.linhaT ? this.linha : '', s = M.fase === 'penaltis' || M.pen ? 'Penáltis' : M.fase === 'intervalo' ? 'Intervalo' : M.fase === 'fim' ? 'Fim do jogo' : `${M.minuto}′`; a = s + '|' + T; if (a !== this.smA) { this.smA = a; this.sm.textContent = s; if (T) this.sm.append(' · ', el('em', '', T)); }
    const S = M.serie; if (S && this.pk !== S.k) { this.pk = S.k; this.pt.hidden = false; this.pt.textContent = ''; for (const L of S.L) { const x = el('span'); for (let i = 0; i < max(3, S.L[0].length, S.L[1].length); i++) x.append(el('u', L[i] === undefined ? '' : L[i] ? 'sim' : 'nao')); this.pt.append(x); } }
    const f = this.seg && this.cg > 0.04; if (this.fE.hidden === f) this.fE.hidden = !f; if (f) this.fU.style.width = `${round(clamp(this.cg / CARGA, 0, 1) * 100)}%`;
    /* sem bola, o botão grande é o do carrinho */ if (g.tel) { const d = M.b.dono, k = M.fase === 'joga' && d && d.t === 1; veste(this.bC, k ? 'carrinho' : 'pontape', k ? 'Carrinho' : 'Chutar'); veste(this.bP, k ? 'mao' : 'seta', d && d !== M.eu && d.t === 0 ? 'Pedir' : 'Passar'); }
  }
  diz(t, s = 2.6) { this.linha = t; this.linhaT = this.g.time + s; }

  // ---------- O que quem joga manda ----------
  // Está a bater uma bola parada (ou a ver baterem-na nos penáltis finais)?
  get bate() { const q = this.M?.par; return !!q && (this.M.fase === 'parada' && q.quem === this.M.eu && (q.tipo === 'penalti' || q.tipo === 'falta') || this.M.fase === 'penaltis'); }
  antes(dt) {
    const g = this.g, p = g.player, I = g.input, M = this.M; p.cam.trava = false; if (this.st !== 'joga' || !M) return; const E = this.E, eu = M.eu, par = M.par, livre = g.state === 'play' && !g.menuOpen && !g.paused && !g.cut && !this.n.falando, B = this.bate, F = M.fase;
    p.cam.yaw = this.cy ?? 0; p.cam.mode = 0; p.furtivo = false; p.preso = B || F === 'monta' || F === 'golo' || F === 'intervalo' || F === 'empate' || F === 'fim'; const mx = livre ? I.moveX : 0, my = livre ? I.moveY : 0, ml = min(1, hypot(mx, my)), a = atan2(-mx, my) + p.cam.yaw; E.wx = ml > 0.12 ? this.r * sin(a) * ml : 0; E.wz = ml > 0.12 ? this.r * cos(a) * ml : 0;
    const fogo = livre && !!(I.fogo || I.k.Space), press = livre && !!(I.hit.M0 || I.hit.Space), passa = livre && !!(I.k.KeyE || I.mouseB[2] || I.k.M2), tem = M.b.dono === eu, d = M.b.dono;
    if (press) { if (F === 'joga' && d && d.t === 1 && d.st !== 'agarra') { E.bate = true; this.seg = false; } else { this.seg = true; this.cg = 0; } } if (this.seg) { if (fogo) this.cg += dt; else { this.seg = false; if (this.cg < 4 || tem || B) E.solta = true; } } E.carrega = !!this.seg; E.forca = clamp(this.cg / CARGA, 0, 1);
    if (passa && !this.pa) { this.pa = true; this.paT = 0; this.paF = false; } if (this.pa) { this.paT += dt; if (!passa) { if (!this.paF) E.passa = 'curto'; this.pa = false; } else if (this.paT > 0.3 && !this.paF) { E.passa = 'alto'; this.paF = true; } }
    /* a falta directa: primeiro corre-se para a bola, só depois se bate */ if (B && F === 'parada' && par.tipo === 'falta') { if ((E.solta || E.passa) && !this.arr && M.tq > 0.6 && this.posto) this.arr = { t: 0.3, f: E.forca, wx: E.wx, wz: E.wz, passa: E.passa }; E.solta = E.passa = false; if (this.arr) { const q = this.arr; p.vaiA = { ...this.sitio(par.x, par.z), v: 5 }; if ((q.t -= dt) <= 0) { this.arr = null; E.forca = q.f; E.wx = q.wx; E.wz = q.wz; if (q.passa) E.passa = q.passa; else E.solta = true; } } } else this.arr = null; if (par?.tipo === 'penalti' && par.quem === eu && par.f === 'corre') p.vaiA = { ...this.sitio(par.x + 0.12, par.z - M.s(0) * 0.3), v: 5 };
    const t = I.touch, corre = t.on ? (t.f ?? 0) > 1.18 : I.run; I.run = corre && ml > 0.3; p.peso = (I.run && !p.estafado ? 1 : 1.62) * M.S.perna * (tem ? 0.93 : 1) * (eu.st === 'cai' ? 0.02 : eu.st === 'levanta' ? 0.35 : 1);
    if (livre) { for (const k of ['M0', 'M2', 'Space', 'KeyE', 'KeyF', 'KeyQ', 'KeyX', 'KeyZ', 'KeyR', 'KeyC', 'KeyV']) I.hit[k] = 0; } I.jump = I.aim = false;
  }

  // ---------- Cada passo ----------
  update(dt) {
    const g = this.g, n = this.n, p = g.player; this.t += dt; if (this.st === 'poe') { p.preso = true; if (this.t > 0.7 && (this.t > 6 || [...this.looks.flat(), this.lJ].every(l => temMalha(l, 12)))) this.poe(); return; } if (this.st === 'x') return;
    const M = this.M, E = this.E, q = this.q, r = this.r; if (p.car) return n.acaba('largou'); if (this.st === 'joga' && n.accao('tr:des', 'Desistir', { tecla: 'T', d: 30, sempre: true })) return n.acaba('desistiu');
    /* não se sai do campo a meio de uma jogada */ let x = r * (p.pos.x - q.x), z = r * (p.pos.z - q.z); const cx = clamp(x, -q.B - 1.7, q.B + 1.7), cz = clamp(z, -q.L - 1.1, q.L + 1.1); if (this.st === 'joga' && (cx !== x || cz !== z)) { p.desloca(r * (cx - x), 0, r * (cz - z)); x = cx; z = cz; }
    E.x = x; E.z = z; E.vx = r * p.vel.x; E.vz = r * p.vel.z; E.yaw = this.mundo(p.yaw); const N = max(1, ceil(dt / 0.0171)); for (let i = 0; i < N; i++) { M.passo(dt / N, E); E.solta = E.passa = E.bate = false; if (this.muda) { this.muda = false; this.poeEu(); } }
    this.fases(dt); this.corpos(dt); this.poeBola(dt); this.placar(); this.banc?.update(); if ((this.lT = (this.lT || 0) - dt) < 0) { this.lT = 1.5; this.limpaCampo(); } if (this.dicaT > 0 && (this.dicaT -= dt) <= 0 && !this.L.sabe) { this.L.sabe = 1; g.hud.hint('<b>Espaço</b> ou clique: segura para chutar · <b>E</b>: passar (segura para ir pelo ar) · <b>Shift</b>: correr. Sem bola, <b>Espaço</b> faz o carrinho', 9, 'Segura <b>Chutar</b> para dar força · toca em <b>Passar</b> · sem bola, faz o carrinho'); }
  }
  // As passagens de uma fase para a outra, com a imagem a escurecer entre elas
  fases(dt) {
    const g = this.g, M = this.M, F = M.fase; if (F !== this.F0) { this.F0 = F; this.fT = 0; } this.fT += dt; if (F === 'golo' && M.tf < 0.5 || F === 'intervalo' && this.fT > 3.4 || F === 'empate' && this.fT > 3) g.fade(1); if (F === 'intervalo' && this.fT > 4) M.segunda(); else if (F === 'empate' && this.fT > 3.6) M.comecaSeries(); if (this.muda) { this.muda = false; this.poeEu(); }
    const S = M.serie; if (F === 'penaltis' && S.res && S.td < 0.45 && S.td > 0) g.fade(1);
    /* quem joga vai bater: um corte e já está atrás da bola */ const q = M.par; if (F === 'parada' && this.bate && !this.posto && this.vai === undefined) { this.vai = 0.9; } if (this.vai !== undefined) { this.vai -= dt; if (this.vai < 0.4) g.fade(1); if (this.vai < 0) { this.vai = undefined; g.fade(0); if (this.bate && F === 'parada') { const s = M.s(0), dx = -q.x, dz = s * M.L - q.z, l = hypot(dx, dz) || 1, k = q.tipo === 'penalti' ? 1.9 : 1.6; this.poeEu(q.x - dx / l * k + dz / l * 0.3, q.z - dz / l * k - dx / l * 0.3, atan2(dx, dz)); this.posto = true; this.corta = true; } } } if (F !== 'parada') this.posto = false;
    if (this.st === 'fim' && (this.fimT -= dt) < 0) { this.st = 'fim2'; this.L.mostra(this); }
  }
  corpos(dt) {
    const g = this.g, M = this.M, P = g.peds, F = M.fase, b = M.b, par = M.par; if ((this.oT = (this.oT || 0) - dt) < 0) { this.oT = 0.5; const c = g.camera.position, lim = { movel: 7, baixa: 9 }[g.qname] ?? 16, d = w => { const s = this.sitio(w.p.x, w.p.z); return hypot(s.x - c.x, s.z - c.z); }; [...this.B].map(w => [d(w) + (w.p === this.J ? 8 : 0), w]).sort((a, c2) => a[0] - c2[0]).forEach(([, w], i) => { w.pode = i < lim; }); }
    /* quem apita */ { const J = this.J, s = b.vz < -2 ? 1 : -1, tx = clamp(b.x - 6 * (b.x > 4 ? 1 : b.x < -4 ? -1 : -1), -M.B, M.B), tz = clamp(b.z + s * 5, -M.L + 4, M.L - 4), dx = tx - J.x, dz = tz - J.z, d = hypot(dx, dz), v = d < 1.2 ? 0 : min(5, d * 0.7); J.vx = damp(J.vx, d ? dx / d * v : 0, 4, dt); J.vz = damp(J.vz, d ? dz / d * v : 0, 4, dt); J.x += J.vx * dt; J.z += J.vz * dt; J.sp = hypot(J.vx, J.vz); J.yaw = J.sp > 0.8 ? atan2(J.vx, J.vz) : atan2(b.x - J.x, b.z - J.z); }
    const tg = F === 'golo' ? M.quemMarcou : F === 'fim' && this.res ? (this.res.v > 0 ? 0 : this.res.v < 0 ? 1 : -1) : -1; for (const w of this.B) {
      const p = w.p, e = w.e, s = this.sitio(p.x, p.z); e.pos.set(s.x, this.chao(s.x, s.z), s.z); e.yaw = this.mundo(p.yaw); e.sp = p.st === 'livre' || p === this.J ? p.sp : p.st === 'agarra' ? min(p.sp, 1) : 0; let k = 0, ja = false; if (p.st === 'carrinho') { k = POSE.carrinho; ja = true; } else if (p.st === 'cai') { k = POSE.chao; ja = true; } else if (p.st === 'agarra' && b.dono === p) k = POSE.carrega; else if (tg === p.t && p.sp < 3.4) k = p.i % 3 ? POSE.festeja : POSE.aplaude; else if (F === 'parada' && par?.tipo === 'lancamento' && par.quem === p && par.posta && hypot(p.x - par.x, p.z - par.z) < 1.2) { k = POSE.lanca; ja = true; } else if (p.gr && p.sp < 3 && (F === 'joga' || this.bate) && hypot(b.x - p.x, b.z - p.z) < 22 && !w.mg) k = POSE.baliza; w.pose(k, ja); w.passa(dt); if (!w.pode && e._b && !w.mg) { w.tira(); } P.mostra(e, dt, 99, w.pode);
    }
    const eu = M.eu; this.meu.q = eu.st === 'carrinho' ? POSE.carrinho : eu.st === 'cai' ? POSE.chao : tg === 0 ? POSE.festeja : 0; this.meu.passa(dt);
  }
  poeBola(dt) {
    const g = this.g, M = this.M, b = M.b, m = this.b, s = this.sitio(b.x, b.z), y0 = this.chao(s.x, s.z), R = 0.11 * this.kb, d = b.dono, par = M.par; m.position.set(s.x, y0 + max(R, b.y + R - 0.11), s.z); m.rotation.x += this.r * b.vz * dt / R; m.rotation.z -= this.r * b.vx * dt / R; let mao = null; if (d && d.st === 'agarra') mao = d; else if (M.fase === 'parada' && par?.tipo === 'lancamento' && par.posta && par.quem !== M.eu && hypot(par.quem.x - par.x, par.quem.z - par.z) < 1.2) mao = par.quem; else if (d && d !== M.eu && d.t !== undefined && b.vx === 0) { m.rotation.x += this.r * cos(d.yaw) * d.sp * dt / R; m.rotation.z -= this.r * sin(d.yaw) * d.sp * dt / R; } if (d === M.eu) { m.rotation.x += g.player.vel.z * dt / R; m.rotation.z -= g.player.vel.x * dt / R; } if (mao?.bo?.maos?.(this.v1)) m.position.copy(this.v1);
    const h = m.position.y - y0; this.somb.position.set(m.position.x, y0 + 0.035, m.position.z); this.somb.scale.setScalar(clamp(1.25 - h * 0.12, 0.5, 1.25)); this.somb.material.opacity = clamp(0.5 - h * 0.05, 0.16, 0.5); const p = g.player, F = M.fase, jogo = F === 'joga' || F === 'parada' || F === 'monta'; this.anel.visible = jogo && !this.bate; this.anel.position.set(p.pos.x, y0 + 0.03, p.pos.z); this.anel.material.color.set(d === M.eu ? '#ffd08a' : '#ffffff'); if ((this.aT = (this.aT || 0) - dt) < 0) { this.aT = 0.12; this.alvo = jogo && d === M.eu ? M.alvoPasse(this.E.wx, this.E.wz) : null; } const a = this.alvo; this.anelP.visible = !!a && !this.bate; if (a) { const w = this.sitio(a.x, a.z); this.anelP.position.set(w.x, y0 + 0.03, w.z); }
    /* a mira dos livres e dos penáltis: o lado é do manípulo, a altura é da força */ const B = this.bate && par.quem === M.eu && (this.posto || F === 'penaltis') && (par.tipo === 'falta' || !par.f || par.f === 'espera'); this.mira.visible = !!B; if (B) { const f = this.arr ? this.arr.f : this.seg ? this.E.forca : 0.35, wx = this.arr ? this.arr.wx : this.E.wx, u = par.tipo === 'penalti' ? clamp(wx * 1.1, -1, 1) * (GOL - 0.35) : abs(wx) > 0.22 ? clamp(wx * 1.25, -1, 1) * (GOL - 0.42) : 0, w = this.sitio(u, M.s(0) * M.L); this.mu = damp(this.mu ?? u, u, 14, dt); const w2 = this.sitio(this.mu, M.s(0) * M.L); this.mira.position.set(w2.x, y0 + 0.24 + f * f * 2.05, w.z); }
  }

  // ---------- A câmara ----------
  olho(c, dt) {
    const g = this.g, M = this.M, q = this.q, r = this.r, b = M.b, e = M.eu, P = this.v1, F = M.fase; g.input.look?.(); let px, py, pz, ax, ay, az, fov, kp = 3.4, ka = 5; const y0 = q.y, W = innerWidth / max(1, innerHeight);
    if (this.bate && (this.posto || F === 'penaltis')) { /* atrás da bola, com a baliza inteira à frente */ const k = M.par, s = M.s(k.t), dx = -k.x, dz = s * M.L - k.z, l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, D = k.tipo === 'penalti' ? 5.4 : 5; px = k.x - ux * D + uz * 1.15; pz = k.z - uz * D - ux * 1.15; py = 2.15; ax = lerp(k.x, 0, 0.9) * 0.6 + (k.f === 'voa' ? b.x * 0.25 : 0); az = s * M.L; ay = 1.05; fov = 46; this.cy = this.mundo(atan2(ux, uz)); if (k.t === 1) kp = 5; }
    else if ((F === 'golo' || F === 'fim' && this.res?.v > 0) && (F === 'fim' || M.quemMarcou === 0) && (F === 'fim' || M.tf < 4.4)) { /* à volta de quem marcou */ const h = F === 'fim' ? e : M.heroi || e, T = F === 'fim' ? this.fT : 4.4 - M.tf; if (!this.volta) { this.volta = atan2(-1, 0.4 * sign(b.z || 1)); this.corta = true; } const a = this.volta + T * 0.42; px = h.x + sin(a) * 5; pz = h.z + cos(a) * 5; py = 1.75; ax = h.x; az = h.z; ay = 1.15; fov = 42; kp = 9; ka = 9; }
    else { this.volta = 0; const [D, H, f] = M.L < 21 ? [12.4, 7.6, 43] : M.L < 32 ? [15.5, 9.2, 44] : [18, 10.8, 45], lz = b.z + clamp(b.vz * 0.3, -3.5, 3.5), dz = abs(e.z - lz), k = F === 'joga' || F === 'parada' ? 0.55 : 0.5, fx = lerp(e.x, b.x, 0.5), fz = clamp(lerp(e.z, lz, k), -M.L + 5, M.L - 5), sep = clamp((dz * (1.6 / W) - 13) / 16, 0, 1); px = fx * 0.7 - D; py = H; pz = fz; ax = fx + 0.6; ay = 0.4; az = fz; fov = f + sep * 15; this.cy = this.mundo(PI / 2); }
    const w = this.sitio(px, pz), v = this.sitio(ax, az), k = this.corta; if (k) { this.cp.set(w.x, y0 + py, w.z); this.ca.set(v.x, y0 + ay, v.z); this.fov = fov; this.corta = false; } else { this.cp.set(damp(this.cp.x, w.x, kp, dt), damp(this.cp.y, y0 + py, kp, dt), damp(this.cp.z, w.z, kp, dt)); this.ca.set(damp(this.ca.x, v.x, ka, dt), damp(this.ca.y, y0 + ay, ka, dt), damp(this.ca.z, v.z, ka, dt)); this.fov = damp(this.fov, fov, 3, dt); } P.copy(this.cp); if (this.abana > 0) { this.abana -= dt; P.y += sin(g.time * 60) * 0.05 * this.abana; } c.position.copy(P); if (c.fov !== this.fov) { c.fov = this.fov; c.updateProjectionMatrix(); } c.lookAt(this.ca);
  }

  // ---------- O que acontece no campo ----------
  som(k, v) { const a = this.g.audio, b = this.M.b, s = this.sitio(b.x, b.z); if (k === 'chuto') a.burst(0.07, 230, 80, 0.16 + v * 0.34); else if (k === 'toque') a.burst(0.045, 260, 120, 0.12); else if (k === 'ferro') { a.tone(620, 560, 0.5, 0.2, 'triangle'); a.burst(0.06, 2400, 900, 0.2); } else if (k === 'apito') a.voz?.('apito', s.x, 1.6 + this.q.y, s.z); else a.voz?.(k, s.x, 1.5 + this.q.y, s.z); }
  clamor(k, t = 0) { const g = this.g; g.n.m.gente.mult.clamor(this.banc ? 2 : 8, k); if (k > 0.8) { this.povo?.reage('golo', 4.5, t); this.banc?.festa(4.5, t === 0 ? 1 : 0.55); } else if (k > 0.4) this.povo?.reage('aplauso', 2); }
  ev(k, d) {
    const g = this.g, H = g.hud, M = this.M, R = this.rel, w = d?.quem?.bo, eu = M && d?.quem === M.eu;
    if (k === 'monta') { this.muda = !!M; this.corta = true; this.posto = false; this.volta = 0; if (M) { g.fade(0); for (const b of this.B) if (b.mg) { b.mg = null; if (b.e._b) b.e._b.root.rotation.z = 0; } } return; } if (!M) return;
    if (k === 'apito') { this.som('apito'); if (d.parte === 1 && d.t < 0.1) R.diz('comeca', '', 1); }
    else if (k === 'passe') { w?.chuta?.(0.65); this.som('toque'); } else if (k === 'chuto') { if (!this.cab) w?.chuta?.(1.15); this.cab = false; this.som('chuto', clamp((d.v || 15) / 28, 0.3, 1)); } else if (k === 'cabeca') { w?.cabeceia?.(); if (eu) this.meu.ct = 0; } else if (k === 'alivio') w?.chuta?.(1.1);
    else if (k === 'carrinho') { const s = this.sitio(d.quem.x, d.quem.z); g.fx.poeira?.(this.v1.set(s.x, this.chao(s.x, s.z), s.z), 4, 0.7); g.audio.burst(0.22, 900, 300, 0.12); if (eu) { const p = g.player, a = this.mundo(d.a); p.rolaT = 0.62; p.rolaV = 7.6; p.rolaX = sin(a); p.rolaZ = cos(a); p.rolaN = 0; p.yaw = a; } }
    else if (k === 'corte' || k === 'roubo') this.som('toque'); else if (k === 'ferro') { this.som('ferro'); this.clamor(0.5); R.diz('ferro', '', 2); } else if (k === 'mergulha') w?.atira?.(d);
    else if (k === 'defesa') { this.som('toque'); if ((d.v || 0) > 13) { this.clamor(0.5); R.diz('defesa', d.quem.nome, 1); } }
    else if (k === 'golo') this.golo(d); else if (PARADA[k]) { this.diz(d.meu ? 'Bates tu!' : PARADA[k]); this.vai = undefined; this.posto = false; if (k === 'falta' || k === 'penalti') this.som('apito'); if (k === 'penalti') R.diz('penalti', '', 2); else if (k === 'baliza' && M.remate && M.T - M.remate.T < 3) R.diz('fora', '', 1); }
    else if (k === 'faltou') { const s = this.sitio(d.a.x, d.a.z); g.fx.poeira?.(this.v1.set(s.x, this.chao(s.x, s.z), s.z), 5, 0.8); g.audio.voz?.('dor', s.x, this.q.y + 1, s.z); if (d.a === M.eu) { this.abana = 0.5; g.player.vel.multiplyScalar(0.2); } if (d.amarelo) { this.J.bo.e.gesto(POSE.aponta, 2.2); R.diz('amarelo', d.quem.nome, 1); } }
    else if (k === 'corre') { if (eu) this.som('toque'); }
    else if (k === 'intervalo') { this.som('apito'); this.seg = false; H.banner('Intervalo', `${this.E0.nome} ${M.golos[0]} – ${M.golos[1]} ${this.E1.nome}`); } else if (k === 'empate') { this.som('apito'); H.banner('Empate!', 'Decide-se nos penáltis: três para cada lado'); }
    else if (k === 'vez') { this.corta = true; this.muda = true; this.arr = null; this.seg = false; g.fade(0); this.diz(eu ? 'Bates tu: escolhe o lado e a força' : `Bate ${d.quem.nome}: escolhe para onde se atira ${M.par.gr?.nome || 'quem defende'}`, 6); }
    else if (k === 'marcou') { H.big(d.golo ? 'Golo!' : d.como === 'defesa' ? 'Defendeu!' : 'Para fora!', 'alto'); const bom = d.golo === (d.t === 0); this.clamor(bom ? 1 : 0.5, d.t); if (bom) g.audio.success?.(); } else if (k === 'fim') this.fim();
  }
  golo(d) {
    const g = this.g, M = this.M, p = g.player, eu = d.quem === M.eu && !d.pro, nosso = d.t === 0; this.som('apito'); this.clamor(nosso ? 1 : 0.7, d.t); g.hud.banner(nosso ? 'Golo!' : `Golo: ${this.E1.nome}`, `${d.pro ? 'Na própria baliza' : d.quem?.nome || ''} · ${d.minuto}′ · ${M.golos[0]}–${M.golos[1]}`, nosso ? 'bom' : ''); this.seg = false; if (eu) { this.meus++; g.stats.golos = (g.stats.golos || 0) + 1; g.n.m.gente.reac.foi('golo', p.pos); } if (nosso) { g.audio.success?.(); this.confete(); }
    this.n.daqui(1.4, () => { if (this.st !== 'joga') return; if (d.pro) this.rel.diz('proprio', '', 2); else if (eu) this.rel.diz('meu', '', 2); else if (nosso) this.rel.diz(d.passe === M.eu ? 'passe' : 'nosso', d.quem?.nome || '', 2); else this.rel.diz('deles', d.quem?.nome || '', 2); });
  }
  confete() { const g = this.g, M = this.M, s = this.sitio(0, M.s(0) * (M.L - 1)), C = [[0.85, 0.33, 0.12], [1, 0.85, 0.3], [0.95, 0.95, 0.9]], y = this.q.y; for (let i = 0; i < 40; i++) { const a = random() * 6.283, v = 2 + random() * 5, c = C[i % 3]; g.fx.spark.add({ x: s.x + (random() - 0.5) * 9, y: y + 2.4, z: s.z, vx: sin(a) * v, vy: 4 + random() * 5, vz: cos(a) * v, l: 1.5 + random(), s0: 0.24, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 5, drag: 1.1 }); } }
  fim() { const M = this.M, g = this.g, n = M.pen; this.som('apito'); this.n.daqui(0.5, () => this.st === 'fim' && this.som('apito')); this.v = n ? sign(n[0] - n[1]) : sign(M.golos[0] - M.golos[1]); this.st = 'fim'; this.fimT = 4.2; this.fT = 0; this.seg = false; this.fE.hidden = true; this.bt.hidden = true; this.res = { v: this.v, ...this.L.regista(this) }; g.hud.semTitulo?.(); g.hud.banner(this.res.t, this.res.d, this.v > 0 ? 'bom' : ''); if (this.v > 0) { g.audio.success?.(); this.clamor(1, 0); } else if (this.v < 0) g.audio.fail?.(); }

  // ---------- Arrumar ----------
  // Tudo volta ao que era. m: 'acabou', 'desistiu', 'largou' ou, se lhe aconteceu alguma coisa, 'fim' e 'detido'
  fecha(m) {
    if (this.fechou) return; this.fechou = true; const g = this.g, n = this.n, p = g.player, ja = !!this.M; this.st = 'x'; if (n.vista) n.vista = null; document.body.classList.remove('bola'); this.caixa?.remove(); this.fE?.remove(); this.bt?.remove(); this.paz?.(); p.preso = false; p.peso = 1; p.rolaT = 0; p.vaiA = null; p.cam.mode = this.modo0 || 0; p.cam.trava = this.trava0; if (this.meu && p.aposPose === this.meu.f) p.aposPose = null; if (p.traje === this.roupa?.av && this.roupa) { p.traje = null; n.m.perfil?.poeCorpo?.(); }
    for (const b of this.B) b.tira(); this.B = []; this.b?.removeFromParent(); this.povo?.tira(); this.banc?.tira(); if (this.O) { this.O.removeFromParent(); this.O.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
    if (ja && (m === 'acabou' || m === 'desistiu') && !p.car && g.state === 'play' && !g.dying) { const s = this.L.beira(this.q); p.place(s.x, s.y + 0.05, s.z, s.yaw); p.cam.pitch = 0.18; } if (m === 'desistiu') g.hud.toast('Saíste do jogo'); if (g.state === 'play' && !g.dying) { g.fadeV = 1; g.fade(0); } this.L.acabou(this, m);
  }
}
