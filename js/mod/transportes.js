// Motas, bicicletas, barcos, helicóptero e avião espalhados pela cidade.
import * as THREE from 'three';
import { G } from '../physics.js';
import { SEA } from '../materials.js';
import { clamp, damp, wrapAngle } from '../util.js';
import { FABRICA } from '../rede.js';
import { DuasRodas, S_MOTAS, poeCapacete, tiraCapacete } from '../veiculos/duasrodas.js';
import { Triciclo, S_TRES } from '../veiculos/triciclo.js';
import { Heli, Aviao, S_HELI, S_AVIAO } from '../veiculos/voadores.js';
import { Boat, BARCOS } from '../barco.js';
import { modeloBarco } from '../veiculos/modbarcos.js';
import { modeloHeli, modeloAviao } from '../veiculos/modar.js';
import { vagar } from '../vagar.js';
import { Paraquedas, PainelVoo, limites, olhos, nuvens, fronteira, sopro } from '../veiculos/ar.js';
import { Sitios } from '../veiculos/sitios.js';
import { Kupapatas } from '../veiculos/kupapata.js';
import { Desafios } from '../veiculos/desafios.js';
import { Mar } from '../veiculos/mar.js';
import { Amigos } from '../veiculos/amigos.js';

const pick = a => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
// Tudo o que este módulo sabe criar. preco = compra, aluguer = Kz por saída (até o deixar longe), carta = documento que uma loja pode pedir.
// Os preços seguem a escala do jogo (uma missão paga 2 500 a 40 000 Kz) e estão todos aqui
export const TIPOS = {
  mota: { nome: 'Kissonde 150', grupo: 'terra', preco: 45000, aluguer: 600, carta: 'A', cor: '#b3261a', desc: 'A mota dos pilotos. Capacete incluído', faz: (g, p, y, c) => new DuasRodas(g, 'mota', p, y, c) },
  rapida: { nome: 'Onça RR', grupo: 'terra', preco: 165000, aluguer: 2500, carta: 'A', cor: '#0b6f86', desc: 'Passa dos 170. Trava cedo', faz: (g, p, y, c) => new DuasRodas(g, 'rapida', p, y, c) },
  tresrodas: { nome: 'Jimbo 250', grupo: 'terra', preco: 72000, aluguer: 900, carta: 'A', cor: '#1f5fa8', desc: 'Três rodas de carga. Cabe a arca e cabes tu', faz: (g, p, y, c) => new Triciclo(g, p, y, c) },
  bicicleta: { nome: 'Kinga da Praia', grupo: 'terra', preco: 9000, aluguer: 150, carta: null, cor: '#2f7f46', desc: 'Não gasta gasolina e passa em qualquer beco', faz: (g, p, y, c) => new DuasRodas(g, 'bicicleta', p, y, c) },
  heli: { nome: S_HELI.nome, grupo: 'ar', preco: 3800000, aluguer: 7500, carta: 'voo', cor: '#1f6f8a', alto: S_HELI.patim + 0.03, desc: 'Helicóptero de quatro lugares. Pára no ar', faz: (g, p, y, c) => new Heli(g, p, y, c) },
  aviao: { nome: S_AVIAO.nome, grupo: 'ar', preco: 2900000, aluguer: 6000, carta: 'voo', cor: '#c8452a', alto: S_AVIAO.patim + 0.03, desc: 'Avião de hélice. Precisa de pista', faz: (g, p, y, c) => new Aviao(g, p, y, c) },
};
for (const [k, preco, aluguer, carta, desc] of [['chata', 110000, 1000, 'barco', 'Barco de pesca com motor'], ['canoa', 12000, 250, null, 'A remos, para passear na baía'], ['motadagua', 190000, 2000, 'barco', 'Salta nas ondas. Agarra-te bem'], ['lancha', 640000, 3500, 'barco', 'Rápida e a direito. Com nitro quase voa'], ['iate', 2600000, 9000, 'barco', 'Doze metros, com o comando em cima'], ['patrulha', 0, 0, 'barco', 'Da polícia marítima'], ['catamara', 0, 0, 'barco', 'Barco de passageiros']]) TIPOS[k] = { nome: BARCOS[k].nome, grupo: 'agua', preco, aluguer, carta, desc, cor: BARCOS[k].cor || '#ffffff', faz: (g, p, y, c) => new Boat(g, p, y, k, c) };
for (const k in TIPOS) FABRICA[k] = (g, pos, yaw, cor) => TIPOS[k].faz(g, pos, yaw, cor || TIPOS[k].cor);

// Como se conduz cada coisa: aparece da primeira vez que se entra e fica no guia
export const MANUAL = {
  mota: ['Mota', '<b>W</b> acelera, <b>S</b> trava, <b>A D</b> deitam a mota. <b>Shift</b> com <b>W</b> levanta a roda da frente.', 'A alavanca deita a mota. Com Nitro levantas a roda da frente.'],
  bicicleta: ['Kinga', '<b>W</b> pedala, <b>Shift</b> pedala de pé e cansa, <b>S</b> trava, <b>Espaço</b> derrapa.', 'Acelerar pedala, a alavanca vira. Nitro para pedalar de pé.'],
  tresrodas: ['Três rodas', '<b>W S</b> gás e travão, <b>A D</b> guiador. Entra devagar nas curvas, que ela tomba.', 'Entra devagar nas curvas, que ela tomba.'],
  heli: ['Helicóptero', '<b>Espaço</b> sobe, <b>Shift</b> desce, <b>W A S D</b> inclinam, <b>Q E</b> rodam. Larga tudo e fica parado no ar.', 'Subir e Descer à direita, manípulo para andar. Larga tudo e fica parado no ar.'],
  aviao: ['Avião', '<b>W</b> dá gás e, aos 90 km/h, <b>Espaço</b> sobe. Para pousar, <b>S</b> corta o gás; no fim, levanta o nariz.', 'Acelera e, aos 90 km/h, Subir. Para pousar, Corta; no fim, levanta o nariz.'],
  barco: ['Barco', '<b>W S</b> gás e marcha atrás, <b>A D</b> leme, <b>Shift</b> força. Se encalhares, usa o <b>S</b>.', 'A alavanca é o leme. Se encalhares, usa a marcha-atrás.'],
  canoa: ['Canoa', '<b>W</b> rema, <b>S</b> rema para trás, <b>A D</b> viram. <b>Shift</b> rema forte e cansa.', 'Acelerar rema, a alavanca vira. Nitro rema forte e cansa.'],
  motadagua: ['Mota de água', '<b>W</b> acelera, <b>A D</b> deitam-na. Sem gás quase não vira.', 'Sem gás quase não vira. Uma pancada forte atira-te à água.'],
  queda: ['Queda livre', '<b>W</b> mergulha, <b>S</b> trava a queda, <b>A D</b> viram. <b>Espaço</b> abre a vela.', 'Manípulo para mergulhar e virar. Abrir solta a vela.'],
  vela: ['Pára-quedas', '<b>A D</b> viram, <b>W</b> acelera, <b>S</b> trava. Perto do chão segura <b>S</b> e pousas leve.', 'Manípulo para virar. Perto do chão segura Travar e pousas leve.'],
  pendura: ['À pendura', 'O piloto leva-te à porta. <b>E</b> salta a viagem, <b>F</b> desce já aqui.', 'O piloto leva-te à porta. Os botões em baixo saltam a viagem ou param aqui.'],
  travessia: ['Catamarã', '<b>C</b> muda a câmara, <b>E</b> salta a travessia, <b>F</b> atira-te à água.', 'Arrasta para olhar em volta. Os botões em baixo saltam a travessia ou deitam-te à água.'],
  servico: ['Serviço de piloto', 'Pára junto de quem acena. Travagens e curvas bruscas gastam-lhe a paciência. <b>T</b> parado acaba o turno.', 'Pára junto de quem acena. Travagens e curvas bruscas gastam-lhe a paciência.'],
};
MANUAL.rapida = MANUAL.mota; export const manual = v => MANUAL[v.kind] ? v.kind === 'rapida' ? 'mota' : v.kind : v.boat ? 'barco' : null;

// Uma aeronave de onde o piloto saltou fica entregue a si própria: o helicóptero pousa onde está
// (sobre o mar espera a rasar a água), o avião segue a direito e volta à base sem se ver
function sozinha(g, v) { const p = g.player.pos, d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z), A = v.auto; if (v.dead || v.health < 22 || v.molhado) { v.auto = null; v.driver = null; return; } if (v.kind === 'heli') { const mar = v.naAguaPe; A.sobe = mar ? v.altChao > 1.7 ? -1 : v.altChao < 1.1 ? 0.3 : 0 : -1; A.my = v.speed > 3 ? clamp(-v.fwdSpeed * 0.08, -1, 0) : 0; if (v.pousado) { v.auto = null; v.driver = null; } else if (d > 420) v.remove(); } else { A.gas = v.gas < 0.7 ? 1 : 0; if (d > 520) v.remove(); } }

export default class {
  constructor(g) {
    this.g = g; const n = g.n; this.tipos = TIPOS; this.recorde = {}; this.cap = null; this.mundo = limites(g); this.pq = new Paraquedas(g); this.painel = new PainelVoo(g); this.sitios = new Sitios(g, this); this.kup = new Kupapatas(g, this); this.desafios = new Desafios(g, this); this.mar = new Mar(g, this); this.amigos = new Amigos(g, this);
    /* os modelos fazem-se atrás do menu: feitos à passagem, cada um prendia a imagem de quem ia a conduzir perto da água */ vagar.poe(function* () { for (const k of ['catamara', 'motadagua', 'canoa', 'chata', 'patrulha', 'iate']) for (let i = 0; i < (k === 'chata' ? 4 : 1); i++) { modeloBarco(k, i); yield; } modeloHeli(); yield; modeloAviao(); });
    for (const k in MANUAL) if (k !== 'rapida') n.dica({ id: 't:' + k, titulo: MANUAL[k][0], txt: MANUAL[k][1], toque: MANUAL[k][2], grupo: 'Transportes', primeiro: true });
    n.ouve('entrouCarro', v => { if (v.S?.pista && !v.remoto) this.capacete(v.corCap || '#f4efe2'); if (!g.meusV?.has(v)) return; this.sitios.entrou(v); v.aoEntrar?.(); if (v.S.capacete && !v.remoto) this.capacete(v.color); this.explica(v); });
    n.ouve('vestiu', () => { this.cap = null; const v = g.player.car; if (v?.S.capacete) this.capacete(v.S.pista ? v.corCap || '#f4efe2' : v.color); });
    (g.fx.extra ||= []).push((brilho, dt) => { for (const v of g.meusV || []) v.sombra?.(brilho, dt); });
    const atropela = g.onPedHit; g.onPedHit = (e, s) => { if (!this.encosta(e, s)) atropela.call(g, e, s); };
  }
  // Um encontrão de bicicleta não é um atropelamento: perde-se o balanço e ouve-se das boas. À quarta em menos de um minuto já há queixa
  encosta(e, s) {
    const g = this.g, v = g.player.car; if (v?.kind !== 'bicicleta' || e.officer || s > 7.5) return false; const L = this.toques = (this.toques || []).filter(t => g.time - t < 55); L.push(g.time); const l = v.body.linvel(); v.body.setLinvel({ x: l.x * 0.35, y: l.y, z: l.z * 0.35 }, true); g.player.cam.shake = Math.max(g.player.cam.shake, 0.45); if (L.length > 3) return false;
    g.vida?.fala?.diz(e, pick(['Ei, olha a frente!', 'Toca a campainha, mano!', 'Eh pá! Isso tem travões?', 'Mais devagar com essa kinga!', 'Ai, a minha perna… Vai com calma!']), 2.8, 1.5); if (L.length === 3) g.hud.toast('O cliente está a perder a paciência. Mais devagar', 'alerta'); return true;
  }
  // Da primeira vez em cada tipo de veículo explica-se esse, e não o carro
  explica(v) { const g = this.g, n = g.n, k = manual(v), d = n.dicas.get('volante'); if (d && !d.meu) { const q = d.quando; d.meu = true; d.quando = g => !g.meusV?.has(g.player.car) && q(g); } if (!k || v.remoto || this.desafios.a) return; if (!this.jaCarro && g.told?.car) { g.told.car = 0; g.hud.hint('', 0); } n.ensina('t:' + k); }
  capacete(cor) { const b = this.g.player.b; if (this.cap && this.cap !== b) tiraCapacete(this.cap); poeCapacete(this.g, b, cor); this.cap = b; }
  // O jogador foi ao chão com este veículo
  caiu(v) { this.kup.caiu(v); }
  // O que se pode pedir ao balcão, além de alugar e comprar
  servicos(s) { return [...this.kup.servicos(s), ...this.mar.servicos(s)]; }
  // Cria um veículo destes no sítio pedido, assente no chão ou na água
  cria(tipo, o = {}) { const g = this.g, K = TIPOS[tipo]; if (!K) return null; const x = o.x, z = o.z; let y = o.y; if (y === undefined) { if (K.grupo === 'agua') y = SEA + 0.1; else { const h = g.phys.cast(x, 90, z, 0, -1, 0, 120, G.RAY_STATIC); y = (h ? 90 - h.timeOfImpact : g.city.ground(x, z)) + (K.alto || 0.02); } } const v = K.faz(g, t1.set(x, y, z).clone(), o.yaw || 0, o.cor || K.cor); return v; }

  // Antes de o jogador ler as teclas: em voo, Q e E rodam (não prendem o cabo) e F salta em vez de pousar um pé no ar
  antes(dt) {
    const g = this.g, v = g.player.car, I = g.input; this.jaCarro = !!g.told?.car; if (!v?.voa) return; if (!v.remoto) I.hit.KeyQ = 0; const alto = v.altChao, ar = !v.pousado && alto > 2.2; if (ar) I.hit.KeyE = 0; if (!ar || !I.hit.KeyF || g.cut || g.menuOpen || g.dying) return;
    I.hit.KeyF = 0; if (alto > 26 || (v.dead && alto > 9)) this.pq.salta(v); else g.hud.toast('Baixo de mais para saltar. Sobe um pouco ou pousa', 'alerta');
  }
  update(dt) {
    const g = this.g, p = g.player, v = p.car; this.sitios.update(dt); this.kup.update(dt); this.desafios.update(dt); this.amigos.update(); this.mar.update(dt); this.pq.update(dt); this.painel.update(dt, v, this.pq, this.mar.via || this.kup.via);
    if (v?.voa) { nuvens(g, v, dt, this); fronteira(g, v, this); } if ((this.sT = (this.sT || 0) - dt) < 0) { this.sT = 0.25; for (const u of g.meusV || []) { if (u.kind === 'heli') sopro(g, u); if (u.auto && u.driver === 'auto') sozinha(g, u); } }
    if (v?.remoto && v.S.capacete && !this.cap) this.capacete('#e9e4d8');
    // O capacete sai quando o jogador já está de pé e longe da mota
    if (this.cap && !v?.S.capacete && !this.kup.via && p.st !== 'rag' && !p.b.ragging) { this.capT = (this.capT || 0) + dt; if (this.capT > 0.7) { tiraCapacete(this.cap); this.cap = null; this.capT = 0; } } else this.capT = 0;
    if (v && !v.remoto) { if (v.fezSalto) { const j = v.fezSalto; v.fezSalto = null; if (j.t > 0.7 && j.d > 9) { const k = Math.round(j.t * j.d * 9) + j.v * 1200; p.money += k; g.stats.jump = Math.max(g.stats.jump || 0, j.d); g.hud.toast(`Salto de ${j.d.toFixed(0)} m${j.v ? ` com ${j.v > 1 ? j.v + ' voltas' : 'uma volta'}` : ''} · +${k} Kz`, 'bom'); } } if (v.fezCav && g.fechada) v.fezCav = 0; /* numa prova o que conta é a pista */ if (v.fezCav) { const d = v.fezCav; v.fezCav = 0; const k = Math.round(d * 4); p.money += k; g.hud.toast(`Cavalinho de ${d.toFixed(0)} m · +${k} Kz`, 'bom'); } }
  }
  // Câmaras próprias, por cima da do jogador
  depois(dt) {
    const g = this.g, v = g.player.car; if (g.cut) return; olhos(g, v && g.meusV?.has(v) ? v : null, dt, this); this.pq.depois(dt); this.kup.depois(dt); this.mar.depois(dt); this.amigos.depois(dt);
  }
  guarda() { return { r: this.recorde, s: this.sitios.guarda() }; }
  carrega(o) { this.sitios.carrega(o?.s); if (o?.r) for (const k in o.r) if (typeof o.r[k] === 'number' && isFinite(o.r[k])) this.recorde[k] = o.r[k]; }
}
