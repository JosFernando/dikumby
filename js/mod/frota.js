// Frota: os carros do jogador e tudo o que se faz a um carro sem ser guiá-lo. Entrega, matrícula, ficha para gravar ou
// enviar, luzes com L, sirene com um toque curto na buzina, trocar o pneu, cartão com a marca e o nome.
// O stand, os documentos e a garagem fazem-se por cima disto: catalogo(), entrega(), ficha(), deFicha(), valor(), tira(), adopta().
import * as THREE from 'three';
import { clamp, damp, lerp } from '../util.js';
import { SPECS, coresDe } from '../carros/modelos.js';
import { FRASES, DESTINOS, placaNova, placaValida } from '../carros/atlas.js';
import { MODELOS, modeloDe, marcaDe, nomeDe, emblemaURL } from '../marcas.js';
import { OSSOS as I } from '../people.js';
import { G } from '../physics.js';
import { Vehicle } from '../vehicle.js';
import { el } from '../nucleo.js';

const V = () => new THREE.Vector3(), t1 = V(), t2 = V(), cor = new THREE.Color();
// MAX carros de cada jogador; para lá de LONGE metros o carro guarda-se só como ficha e volta a nascer a PERTO metros
const MAX = 12, LONGE = 190, PERTO = 150, CLASSES = { citadino: 'Citadino', berlina: 'Berlina', desportivo: 'Desportivo', luxo: 'Luxo', jipe: 'Jipe', 'todo-o-terreno': 'Todo-o-terreno', carrinha: 'Carrinha', trabalho: 'Trabalho', transporte: 'Transporte', pesado: 'Pesado', praia: 'Praia', 'serviço': 'Serviço' };
const arr = (x, k = 100) => Math.round(x * k) / k, num = (x, a, b, d) => Number.isFinite(x) ? clamp(x, a, b) : d, suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const existe = t => typeof t === 'string' && Object.hasOwn(SPECS, t), noite = g => g.sky.night > 0.25 || g.sky.rain > 0.4;

const CSS = `
#vname.nao{visibility:hidden}
#fcarro{position:absolute;right:24px;bottom:196px;display:flex;align-items:center;gap:14px;text-align:right;opacity:0;text-shadow:0 2px 6px rgba(14,20,24,.75)}
#fcarro.on{animation:nome 4.8s both}
body.nomecarro #vis{bottom:300px}
@media (max-height:660px){body.nomecarro #presentes{opacity:0}}
#fcarro img{width:62px;height:62px;filter:drop-shadow(0 2px 4px rgba(14,20,24,.6))}
#fcarro span{display:block;font:700 17px/1.1 var(--ui)}
#fcarro strong{display:block;font:400 32px/1.02 var(--sign)}
#fcarro em{display:inline-block;margin-top:5px;padding:1px 8px;border-radius:3px;background:#f3f3ef;color:#16181b;font:700 15px/1.35 var(--ui);letter-spacing:.04em;text-shadow:none}
#fcarro em.preta{background:#101113;color:#e2e2dd}`;

export default class Frota {
  constructor(g) {
    this.g = g; const n = g.n; this.minhas = []; this.k = 0; this.t = this.ta = 0; this.hT = 0; this.heat = 0; n.estilo('frota', CSS);
    const E = this.E = el('div'), im = el('img'), d = el('div'); E.id = 'fcarro'; E.setAttribute('role', 'status'); im.alt = ''; E.addEventListener('animationend', () => this.semCartao()); d.append(el('span'), el('strong'), el('em')); E.append(d, im); document.querySelector('#hud').append(E);
    n.ouve('entrouCarro', v => this.entrou(v)); n.ouve('saiuCarro', v => this.saiu(v)); this.dicas(n);
  }

  // ---------- Os carros do jogador ----------
  // Matrícula nova, diferente das dos carros da rua e das que o jogador já tem
  matricula() { for (;;) { const m = placaNova(); if (!this.minhas.some(e => (e.v?.matricula || e.f.m) === m)) return m; } }
  // Entrega um carro ao jogador. Sem x e z fica no estacionamento vazio mais próximo, ou na berma. Devolve o Vehicle, ou null
  entrega(tipo, o = {}) {
    if (!existe(tipo)) return null; if (this.minhas.length >= MAX) { this.g.hud.toast('Já não tens onde guardar mais carros', 'alerta'); return null; }
    const p = Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x, z: o.z, yaw: o.yaw || 0 } : this.lugarLivre(SPECS[tipo]), q = modeloDe(tipo), v = this.deFicha({ t: tipo, c: o.cor, m: o.matricula, f: o.frase, d: o.destino, s: q?.velho ? 0.35 : 0, g: q?.velho ? undefined : [0, 0.4, 0, 0] }, p); if (!v) return null; this.minhas.push(this.regista(v)); this.g.n.avisa('ganhouCarro', v); return v;
  }
  // Um carro que já anda na rua passa a ser do jogador (comprado a alguém, prémio de uma missão…)
  adopta(v) { if (!v?.asp || v.removed || v.meu || this.minhas.length >= MAX) return false; for (const [i, p] of this.g.traffic.parked) if (p === v) this.g.traffic.estac.levou(i); if (!placaValida(v.matricula)) v.asp.matricula(this.matricula()); this.minhas.push(this.regista(v)); this.g.n.avisa('ganhouCarro', v); return true; }
  // Deixa de ser do jogador: o carro fica onde está, como qualquer outro. Devolve a última ficha
  tira(v) { const i = this.minhas.findIndex(e => e === v || e.v === v); if (i < 0) return null; const [e] = this.minhas.splice(i, 1), f = e.v ? this.ficha(e.v) : e.f; this.larga(e); this.g.n.avisa('perdeuCarro', f); return f; }
  larga(e, some) { this.g.n.marca(e.id); if (!e.v) { if (e.f.x !== undefined) this.g.traffic.estac.reserva(e.f.x, e.f.z, false); return; } const v = e.v; e.v = null; v.meu = null; v.owned = v.keep = false; if (some && v !== this.g.player.car) v.remove(); else v.abandoned = !v.driver; }
  meu(v) { return !!v?.meu; }

  // Ficha: um objecto pequeno (uns 120 bytes) para gravar ou enviar. t tipo, c cor, m matrícula, x z y sítio e rumo;
  // só quando é preciso: f frase e d destino (candongueiros), h saúde, s sujidade, g gasto, u afinação, n nitro, p pneus furados
  ficha(v) {
    if (!v?.asp || !existe(v.kind)) return null; const u = v.mat.userData, w = u.uGasto.value, h = v.dead ? 0 : Math.round(v.health), p = v.wheels.reduce((s, k, i) => s + (k.furo ? 1 << i : 0), 0), o = { t: v.kind, c: '#' + cor.set(v.color).getHexString(), m: v.matricula, x: arr(v.pos.x, 10), z: arr(v.pos.z, 10), y: arr(Math.atan2(v.fwd.x, v.fwd.z)), s: arr(u.uDirt.value), g: [arr(w.x), arr(w.y), arr(w.z), Math.round(w.w)] };
    if (v.S.candongo) { o.f = v.frase; o.d = v.destino; } if (h < 100) o.h = h; if (v.tune !== 1) o.u = arr(v.tune); if (v.blinda) o.b = v.blinda; if (v.calada) o.bc = 1; if (v.nitro < 0.95) o.n = arr(v.nitro); if (p) o.p = p; if (v.asp.capAlvo) o.k = 1; if (v.asp.cara) { o.r = v.asp.rosto; if (v.asp.feito) o.a = v.asp.feito; } return o;
  }
  // Faz um carro a partir de uma ficha. Não confia em nada do que lá vem. Não o regista como do jogador: serve também para os amigos
  deFicha(o, pos) {
    if (!o || typeof o !== 'object' || !existe(o.t)) return null; const x = num(pos?.x ?? o.x, -9000, 9000, NaN), z = num(pos?.z ?? o.z, -9000, 9000, NaN); if (Number.isNaN(x + z)) return null; const g = this.g, op = { matricula: placaValida(o.m) ? o.m : this.matricula(), capota: o.k === 1, rosto: Number.isInteger(o.r) && o.r > 0 ? o.r : 0, feito: o.a & 3 };
    if (Number.isInteger(o.f)) op.frase = clamp(o.f, 0, FRASES.length - 1); if (Number.isInteger(o.d)) op.destino = clamp(o.d, 0, DESTINOS.length - 1); if (Number.isFinite(o.s)) op.dirt = clamp(o.s, 0, 1); if (Array.isArray(o.g) && o.g.length === 4 && o.g.every(Number.isFinite)) op.gasto = [clamp(o.g[0], 0, 1), clamp(o.g[1], 0, 1), clamp(o.g[2], 0, 1), clamp(o.g[3], 0, 60)];
    const v = new Vehicle(g, o.t, typeof o.c === 'string' && /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : coresDe(o.t)[0], V().set(x, g.city.ground(x, z) + 0.04, z), num(pos?.yaw ?? o.y, -7, 7, 0), op); if (Number.isFinite(o.s)) v.mat.userData.uDirt.value = op.dirt;
    v.health = Math.max(12, num(o.h, 0, 100, 100)); v.tune = num(o.u, 1, 1.6, 1); if (o.b) v.blinda = clamp(o.b | 0, 0, 4); if (o.bc === 1) v.calada = true; v.nitro = num(o.n, 0, 1, 1); if (Number.isInteger(o.p)) v.wheels.forEach((k, i) => { if (o.p & 1 << i) { k.furo = 1; v.furos++; v.dents++; } }); v.ctl.hand = 1; return v;
  }
  // e: { id, f ficha, v Vehicle ou null }
  regista(v, e = {}) { v.owned = v.keep = true; v.abandoned = false; v.meu = e; e.v = v; e.f = this.ficha(v); this.assinala(e); return e; }
  assinala(e) { if (e.id) return; const g = this.g; e.id = 'frota' + ++this.k; g.n.marca(e.id, { letra: 'C', cor: '#f1b52a', nome: nomeDe(e.f.t), longe: 260, quando: () => !e.v || g.player.car !== e.v, get x() { return e.v ? e.v.pos.x : e.f.x; }, get z() { return e.v ? e.v.pos.z : e.f.z; } }); }
  // Longe, o carro é só uma ficha com sítio marcado; perto volta a ser carro. O que ardeu ou foi ao fundo vai de reboque para a oficina
  vigia() {
    const g = this.g, F = g.focus, T = g.traffic; for (const e of this.minhas) {
      const v = e.v; if (v) { if (v.removed) { e.v = null; continue; } if (v.driver || v.cable || v.towed) continue; const d = Math.hypot(v.pos.x - F.x, v.pos.z - F.z), mal = v.dead || v.sub > 0.7; if (d < (mal ? 90 : LONGE) || (!mal && v.speed > 0.4) || T.visible(v.pos.x, v.pos.y + 0.6, v.pos.z)) continue; e.f = this.ficha(v); if (mal) { const o = g.n.sitio('oficina'), p = o && this.lugarLivre(v.S, o, 3, 90); if (p) { e.f.x = arr(p.x, 10); e.f.z = arr(p.z, 10); e.f.y = arr(p.yaw); } e.f.h = 25; delete e.f.l; g.hud.toast(`O reboque levou o teu ${nomeDe(v.kind)} para a oficina`); } v.owned = v.keep = false; v.meu = null; v.remove(); e.v = null; T.estac.reserva(e.f.x, e.f.z, true); continue; }
      if (Math.hypot(e.f.x - F.x, e.f.z - F.z) < PERTO) this.poe(e);
    }
  }
  poe(e) { const g = this.g, T = g.traffic, S = SPECS[e.f.t]; let p = null; T.estac.reserva(e.f.x, e.f.z, false); if (!T.clear(e.f.x, e.f.z, 2.6) || !this.cabe(e.f.x, e.f.z, e.f.y, S)) p = this.lugarLivre(S, e.f, 0, 80); const v = this.deFicha(e.f, p); if (v) this.regista(v, e); }
  cabe(x, z, y, S) { const g = this.g, h = g.city.ground(x, z) + 0.85, s = Math.sin(y || 0), c = Math.cos(y || 0); for (const [dx, dz, l] of [[s, c, S.L / 2], [-s, -c, S.L / 2], [c, -s, S.W / 2], [-c, s, S.W / 2]]) if (g.phys.cast(x, h, z, dx, 0, dz, l, G.RAY_STATIC) || Math.abs(g.city.ground(x + dx * l, z + dz * l) + 0.85 - h) > 1.1) return false; return true; }
  // Sítio para deixar um carro: um estacionamento vazio, ou a berma se ficar bem mais perto; por fim ali ao lado. r0 e r1 em metros
  lugarLivre(S, P = this.g.focus, r0 = 8, r1 = 90) {
    const g = this.g, T = g.traffic, E = T.estac, R = T.roads; let b = null, m = r1; if (S.L < 6.4) for (const i of E.idx.em(P.x, P.z, r1)) { const q = E.lista[i], d = Math.hypot(q[0] - P.x, q[2] - P.z); if (d < r0 || d >= m || !E.livre(i) || !T.clear(q[0], q[2], 3.4)) continue; m = d; b = { x: q[0], z: q[2], yaw: q[3] }; } m = Math.min(r1, m - 18);
    for (const e of R.perto(P.x, P.z, r1)) for (const de of [e.a, e.b]) { const n = (e.ln || 1) - 1, L = R.lane(e, de, n), f = clamp(e.hw - R.offset(e, n) - S.W / 2 - 0.25, 0, 1.7); for (let i = 5; i < L.length - 5; i += 2) { const q = L[i], x = q.x - q.dz * f, z = q.z + q.dx * f, d = Math.hypot(x - P.x, z - P.z); if (d < r0 || d >= m || !T.clear(x, z, S.L * 0.5 + 2.4) || T.encostado(x - q.dx * S.L / 2, z - q.dz * S.L / 2, q.dx, q.dz, S.L, S.W / 2)) continue; m = d; b = { x, z, yaw: Math.atan2(q.dx, q.dz) }; } }
    return b || { x: P.x + 4, z: P.z, yaw: 0 };
  }
  // O carro vem ter com o jogador (Tio Beto manda levar): deixa de estar onde estava e nasce num lugar livre aqui perto. Devolve o carro, ou null
  traz(e) {
    const g = this.g, T = g.traffic, F = g.focus; if (!this.minhas.includes(e) || (e.v && !e.v.removed && (e.v.driver || e.v.cable || e.v.towed || e.v.dead))) return null; const p = this.lugarLivre(SPECS[e.f.t], F, 14, 75); if (!Number.isFinite(p.x) || Math.hypot(p.x - F.x, p.z - F.z) < 6) return null;
    if (e.v && !e.v.removed) { e.f = this.ficha(e.v); e.v.owned = e.v.keep = false; e.v.meu = null; e.v.remove(); e.v = null; } else T.estac.reserva(e.f.x, e.f.z, false); const v = this.deFicha({ ...e.f, h: Math.max(55, e.f.h ?? 100), p: 0 }, p); if (!v) return null; this.regista(v, e); return v;
  }
  // Quando se volta ao jogo, o último carro com que se andou está à porta. Quem ainda não tem nenhum fica com o Múcua laranja da oficina
  aPorta({ x, z, yaw }) {
    const g = this.g, T = g.traffic, L = this.minhas.filter(e => !e.v?.driver), onde = e => (e.v && !e.v.removed ? e.v.pos : e.f); if (L.some(e => Math.hypot(onde(e).x - x, onde(e).z - z) < 130)) return null; const e = L.sort((a, b) => (b.q || 0) - (a.q || 0))[0];
    if (!e) { if (this.deu || !g.missions.done || this.minhas.length) return null; this.deu = 1; T.desocupa(x, z); return this.entrega('hatch', { x, z, yaw, cor: '#d9531e' }); }
    if (e.v && !e.v.removed) { e.f = this.ficha(e.v); e.v.owned = e.v.keep = false; e.v.meu = null; e.v.remove(); e.v = null; } else T.estac.reserva(e.f.x, e.f.z, false); Object.assign(e.f, { x, z, y: yaw, h: Math.max(55, e.f.h ?? 100), p: 0 }); T.estac.reserva(x, z, true); T.desocupa(x, z); return e;
  }
  // Para o stand: o que se pode comprar, com tudo o que um cartão precisa. filtro(modelo) escolhe
  catalogo(filtro) { return MODELOS.filter(q => q.venda && (!filtro || filtro(q))).map(q => ({ ...q, extenso: nomeDe(q.tipo), marcaNome: marcaDe(q.marca).nome, origem: marcaDe(q.marca).origem, emblema: emblemaURL(q.marca, 96), cores: coresDe(q.tipo), classeNome: CLASSES[q.classe] || q.classe })); }
  // Quanto dão por ele em segunda mão: cai com o uso e com o estado
  valor(x) { const f = x?.asp ? this.ficha(x) : x, q = f && modeloDe(f.t); if (!q?.preco) return 0; return Math.round(q.preco * (0.4 + 0.32 * (f.h ?? 100) / 100) * (1 - 0.12 * (f.g?.[0] || 0)) * (1 + 0.1 * ((f.u || 1) - 1)) / 500) * 500; }
  guarda() { return this.minhas.length || this.deu ? { ...(this.deu && { m: 1 }), c: this.minhas.map(e => { if (e.v && !e.v.removed) e.f = this.ficha(e.v); return e.q ? { ...e.f, q: e.q } : e.f; }) } : undefined; }
  carrega(o) { for (const e of this.minhas) this.larga(e, true); this.minhas = []; this.deu = o?.m ? 1 : 0; if (!Array.isArray(o?.c)) return; for (const f of o.c.slice(0, MAX)) { if (!f || !existe(f.t) || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue; const e = { f: { ...f }, v: null, q: f.q | 0 }; delete e.f.q; this.assinala(e); this.minhas.push(e); this.g.traffic.estac.reserva(f.x, f.z, true); } }

  // ---------- Entrar e sair ----------
  entrou(v) {
    if (v.meu && typeof v.meu === 'object') v.meu.q = 1 + Math.max(0, ...this.minhas.map(e => e.q || 0)); /* nas motas e nos barcos comprados (js/veiculos/sitios.js) é só um sinal */
    const g = this.g, q = modeloDe(v?.kind); document.querySelector('#vname').classList.toggle('nao', !!(q && v.asp)); this.semCartao(); if (!v || v.remoto || !v.asp) return; if (q) this.cartao(v, q);
    if (g.player.passa === v) { if (!v.semChave) g.n.daqui(0.8, () => { if (g.player.car === v) g.audio.ligar?.(v); }); } else { v.porta(v.local(g.player.pos, t1).x < -0.3 ? 'pfd' : 'pfe', 0.34, 1, true); g.audio.ligar?.(v); }
    // Carro estacionado que não é nosso: às vezes o alarme dispara mesmo
    if (!v.meu && !v.owned && !v.keep && v.temAlarme && !v.arrombado) { v.alarme = 10; g.police.crime(0.15, 'O alarme do carro disparou', false); } if (v.meu) v.alarme = 0; if (v.S.police || v.S.emerg) g.n.ensina('sirene'); if (v.S.candongo) g.n.ensina('praca');
  }
  saiu(v) { if (!v?.asp || v.removed) return; this.semCartao(); if (this.g.player.passa !== v) v.porta(v.local(this.g.player.pos, t1).x < 0 ? 'pfd' : 'pfe', 0.5, 1, true); if (v.S.police || v.S.emerg) v.siren = false; if (v.meu) this.g.n.ensina('meucarro'); }
  semCartao() { this.E.classList.remove('on'); document.body.classList.remove('nomecarro'); }
  cartao(v, q) { const X = this.g.tel; if (X) { const k = 'm:' + v.kind; if (!X.modelos.has(k)) { X.modelos.add(k); X.modelos.add(v.S.nome); X.poe({ i: 'carro', txt: `${marcaDe(q.marca).nome} ${q.nome}`, p: 0, seg: 2.2, gr: 'carro' }); } return; } /* a ficha do modelo só se mostra da primeira vez que se conduz um */ const VM = this.g.avisos?.modelos; if (VM) { if (VM.has('m:' + v.kind)) return; VM.add('m:' + v.kind); } const E = this.E, [d, im] = E.children, m = marcaDe(q.marca), P = d.children[2]; im.src = emblemaURL(q.marca, 124); d.children[0].textContent = `${m.nome} · ${CLASSES[q.classe] || q.classe}`; d.children[1].textContent = q.nome; P.textContent = v.matricula; P.classList.toggle('preta', !v.matricula.startsWith('MAR')); void E.offsetWidth; E.classList.add('on'); document.body.classList.add('nomecarro'); }

  // ---------- Luzes e sirene ----------
  // À noite e com chuva acendem sozinhas; L troca. Outros veículos só obedecem se tiverem o campo farois
  luzes(v = this.g.player.car) { if (!v || v.remoto || v.leva || !(v.asp || 'farois' in v)) return; const g = this.g, sim = !v.lightsOn; v.farois = sim === noite(g) ? undefined : sim; g.audio.tone?.(sim ? 1700 : 1250, sim ? 1500 : 900, 0.03, 0.06, 'square'); (g.stats.tut ||= {}).luzes = 1; }
  sirene(dt, v) { const g = this.g; if (!v.S.police && !v.S.emerg) { this.hT = 0; return; } if (g.input.horn) { this.hT += dt; return; } if (this.hT > 0 && this.hT < 0.26 && g.n.livre({ carro: true })) { v.siren = !v.siren; g.hud.toast(v.siren ? 'Sirene ligada' : 'Sirene desligada'); } this.hT = 0; }

  // ---------- A pé, ao lado do carro ----------
  aPe(dt) {
    const g = this.g, n = g.n, P = g.player.pos; if ((this.ta -= dt) < 0) { this.ta = 0.2; this.alvo = this.roda = null; if (n.livre()) { let b = 3.6; for (const e of this.minhas) if (e.v && !e.v.dead && !e.v.removed) { const d = e.v.pos.distanceTo(P) - e.v.S.W / 2; if (d < b) { b = d; this.alvo = e.v; } } let r = 1.7; for (const v of g.vehicles) if (v.furos && v.asp && !v.driver && !v.dead && v.speed < 0.3 && v.up.y > 0.9 && !v.lock) v.wheels.forEach((k, i) => { if (!k.furo) return; v.world(t1.set(k.x + k.side * 0.5, 0, k.z), t2); const d = Math.hypot(t2.x - P.x, t2.z - P.z); if (d < r) { r = d; this.roda = { v, i, d }; } }); } }
    const R = this.roda; if (R && n.accao('frota:pneu', 'Trocar o pneu', { d: R.d })) { this.roda = null; this.trocaPneu(R.v, R.i); }
  }
  // De joelhos ao pé da roda: macaco, roda fora, roda nova, apertar. Mexer-se larga o trabalho a meio
  trocaPneu(v, i) {
    const g = this.g, n = g.n, p = g.player, k = v.wheels[i], b = p.b, H = b.bones, D = g.desenho, dur = v.S.pesado ? 10 : 6.5; let t = 0, som = 0.9, tirou = false, pos = false; if (p.guia || p.car) return;
    const acaba = ok => { if (p.guia === guia) p.guia = null; v.macaco = null; k.fora = false; D.deitada = null; v.asp.fecha?.('mala'); if (ok) { g.stats.pneus = (g.stats.pneus || 0) + 1; g.hud.toast('Pneu trocado. Siga viagem.', 'bom'); n.avisa('trocouPneu', v); } }, acto = n.comeca('pneu', m => acaba(m === 'feito')); if (!acto && (!g.missions.run || n.act || n.falando || g.dying)) return;
    const sai = m => acto && n.act?.nome === 'pneu' ? n.acaba(m) : acaba(m === 'feito'), guia = dt => {
      const E = g.input; t += dt; if (p.st === 'rag' || g.dying || g.cut || v.removed || v.driver || v.dead || v.speed > 1.2 || (t > 0.7 && t < dur && (Math.abs(E.moveX) + Math.abs(E.moveY) > 0.6 || E.pressed('KeyF')))) { sai('largou'); return; }
      const q = t / dur, K = suave(t / 0.55) * (1 - suave((t - dur) / 0.45)); v.macaco.h = suave((t - 0.4) / 1.2) * (1 - suave((t - dur + 1.1) / 0.9)); v.ctl.hand = 1;
      if (q > 0.36 && !tirou) { tirou = true; k.fora = true; g.audio.ruido?.('o_pneu', 0.5); } if (q > 0.6 && !pos) { pos = true; k.fora = false; if (k.furo) { v.remenda(i); v.dents = Math.max(0, v.dents - 1); } g.audio.ruido?.('o_pneu', 0.45); } if ((som -= dt) < 0 && t < dur - 0.3) { som = q > 0.33 && q < 0.64 ? 0.55 : 0.21; g.audio.ruido?.('o_chave', 0.4); }
      // A roda que sai (ou o sobresselente) deitada no chão
      if (t > 0.5 && t < dur + 0.1) { const S = v.S, m = D.deitada || (D.deitada = { S, m: new THREE.Matrix4(), k: v }); v.world(t1.set(k.x + k.side * 0.62, 0, k.z - 0.95), t2); m.m.compose(t2.setY(g.city.ground(t2.x, t2.z) + S.tw * 0.5), Q1, t1.set(S.tw, S.R * (pos ? 0.95 : 1), S.R)); } else D.deitada = null;
      v.world(t1.set(k.x + k.side * 0.7, 0, k.z), t2); const y = Math.atan2(-k.side * v.fwd.z, k.side * v.fwd.x), gy = g.city.ground(t2.x, t2.z); p.pos.set(damp(p.pos.x, t2.x, 12, dt), Math.max(gy, 0) + 0.02, damp(p.pos.z, t2.z, 12, dt)); p.yaw = y; p.vel.set(0, 0, 0); p.speed = 0; p.grounded = true; p.rb.setTranslation({ x: p.pos.x, y: p.pos.y + 0.88, z: p.pos.z }, true); b.root.visible = p.cam.mode !== 2; b.root.position.copy(p.pos); b.root.rotation.set(0, y, 0); b.pose(dt, { speed: 0 });
      const w = Math.sin(t * (q > 0.33 && q < 0.64 ? 4 : 8.5)), L = (j, x, yy = 0, z = 0) => { const r = H[j].rotation; r.x = lerp(r.x, x, K); r.y = lerp(r.y, yy, K); r.z = lerp(r.z, z, K); }; H[0].position.y -= K * (b.hy - 0.5); L(I.hips, 0.12); L(I.legL, -1.5, 0, 0.12); L(I.shinL, 1.44); L(I.footL, 0); L(I.legR, 0.05, 0, -0.1); L(I.shinR, 1.5); L(I.footR, 0.6); L(I.spine, 0.32, w * 0.07); L(I.chest, 0.16, w * 0.09); L(I.neck, 0.05); L(I.head, 0.16); L(I.armL, -1.02 + w * 0.1, 0, 0.1); L(I.foreL, -0.42 - w * 0.08); L(I.armR, -1.0 - w * 0.22, 0, -0.08); L(I.foreR, -0.5 + w * 0.24);
      if (t < dur) g.hud.prompt(`A trocar o pneu… ${Math.round(clamp(q, 0, 1) * 100)}%`); if (t > dur + 0.45) sai('feito');
    }; v.macaco = { i, h: 0 }; p.guia = guia; v.porta('mala', dur - 0.6, 1);
  }

  // ---------- Som: cada veículo tem de dizer como soa. Quem não diz nada recebe aqui um som pela rotação ----------
  sons() {
    const g = this.g; for (const v of g.vehicles) { const s = v.som || (v.som = { tipo: v.boat ? 'barco' : 'carro', rot: 0, carga: 0, meu: true }); if (!s.meu) continue; const on = v.driver && !v.dead; s.rot = on ? clamp((v.rpm || 0) / (v.S?.red || 6000), 0, 1) : 0; s.carga = on ? clamp(v.ctl?.throttle || 0, 0, 1) : 0; }
    if (g.motos) for (const m of g.motos) { const s = m.som || (m.som = { tipo: 'mota', rot: 0, carga: 0, meu: true }); if (s.meu) { const c = clamp(((m.sp || 0) - (m.spA ?? m.sp ?? 0)) * 3 + 0.3, 0.05, 1); m.spA = m.sp; s.rot = clamp(0.16 + (m.sp || 0) / 18, 0, 1); s.carga = lerp(s.carga, c, 0.1); } }
  }

  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, v = g.player.car; this.sons(); if (v) { this.alvo = this.roda = null; if (!v.remoto && !v.leva && v.S) { if (g.input.pressed('KeyL') && g.n.livre({ carro: true })) this.luzes(v); this.sirene(dt, v); } } else { this.hT = 0; this.aPe(dt); } if ((this.t -= dt) < 0) { this.t = 0.5; this.vigia(); }
  }

  // ---------- Dicas ----------
  dicas(n) {
    const g = this.g, meu = () => { const v = g.player.car; return v?.asp && !v.remoto && !v.leva ? v : null; }, D = (id, titulo, txt, toque, quando) => n.dica({ id, titulo, txt, toque, quando, grupo: 'Carros' });
    D('luzes', 'Faróis', 'À noite e com chuva acendem sozinhos. <b>L</b> acende e apaga.', 'À noite e com chuva acendem sozinhos. Em <b>Mais</b> há um botão.', () => meu() && noite(g));
    D('derrapar', 'Curva apertada', '<b>Espaço</b> à entrada da curva faz fugir a traseira. Segura-a com gás e volante contrário.', '', () => { const v = meu(); return v && v.speed > 13 && Math.abs(v.ctl.steer) > 0.6 && !v.S.pesado; });
    D('furo', 'Pneu furado', 'O carro puxa para um lado. Pára, sai e carrega em <b>E</b> junto da roda para trocar o pneu.', 'O carro puxa para um lado. Pára, sai e chega-te à roda para trocar o pneu.', () => meu()?.furos > 0);
    D('capotado', 'De rodas para o ar', '<b>X</b> endireita o carro. Se houver fogo, sai primeiro.', 'Toca em <b>Endireitar</b>, à direita. Se houver fogo, sai primeiro.', () => { const v = meu(); return v && v.up.y < 0.3 && v.speed < 3; });
    D('empurra', 'Carro avariado', 'Põe-te atrás do carro e carrega em <b>E</b> para empurrar. Quem ajuda leva uma gasosa.', 'Põe-te atrás do carro e toca no aviso para empurrar. Quem ajuda leva uma gasosa.', () => { const a = g.traffic.cenas?.avaria; return a && !a.pegou && !a.v.removed && a.v.pos.distanceTo(g.focus) < 24; });
    D('meucarro', 'O teu carro', 'Fica onde o deixares. No mapa é um carro amarelo.', 'Fica onde o deixares. No mapa é um carro amarelo.');
    D('sirene', 'Sirene', '<b>H</b> liga e desliga a sirene. Quem vai à frente encosta.', 'A buzina está em <b>Mais</b>. Um toque curto liga e desliga a sirene.');
    D('comitiva', 'Comitiva', 'Quando ouvires a sirene, encosta à direita e deixa passar.', '', () => { for (const s of g.traffic.sirenes) { const p = s.pos || s.p; if (s !== g.player.car && Math.hypot(p.x - g.focus.x, p.z - g.focus.z) < 45) return true; } return false; });
    D('praca', 'Candongueiro nas tuas mãos', '<b>T</b> abre o serviço: apanha quem espera e leva-o ao destino.', 'O aviso abre o serviço: apanha quem espera e leva-o ao destino.');
  }
}
const Q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6, Math.PI / 2));
