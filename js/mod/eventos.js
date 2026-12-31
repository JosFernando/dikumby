// O que está a acontecer na cidade: caça ao kumbu, chuva de kumbu, carrinha furada, malas perdidas, festa, corrida e penáltis na rua, ganhos
// a dobrar, modos especiais, faltas de luz e, na noite de 31 de Dezembro, a passagem de ano na Marginal.
// Começa e acaba no mesmo segundo para toda a gente: js/comum.js diz o quê, quando e onde, e cada jogo faz as mesmas contas (onde caem os
// maços, por onde passa a corrida, quem dança na festa). Cada um tem o seu ficheiro em js/acontece; a caça e a festa estão aqui.
// À vista há uma coisa só, uma etiqueta ao pé do dinheiro com o que está a dar e o tempo que falta. O resto está na lista de quem está na
// cidade, que se abre com K ou a tocar na etiqueta. A jogar só não há nada disto.
import { el } from '../nucleo.js';
import { icone } from '../icones.js';
import { acaso, badalada, cifra, titulo } from '../comum.js';
import { com } from '../gente/vias.js';
import { TIPOS } from '../gente/oficios.js';
import { POSE } from '../gente/poses.js';
import { dancar } from '../noite/sessao.js';
import { clamp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';
import { NORMAL, dizRegras, junta } from '../regras.js';
import { Espalhados, conta, longe, macos, tilinta } from '../acontece/macos.js';
import { Chao, arreda, sitioFesta } from '../acontece/sitio.js';
import { Chuva } from '../acontece/chuva.js';
import { Corrida } from '../acontece/corrida.js';
import { Carrinha } from '../acontece/carrinha.js';
import { Mala } from '../acontece/mala.js';
import { Penaltis } from '../acontece/penaltis.js';
import { Ano, Espectaculo } from '../acontece/ano.js';
import { Meta } from '../acontece/meta.js';
import { Buzio } from '../acontece/buzio.js';
import { Quente } from '../acontece/quente.js';
import { Procurado } from '../acontece/procurado.js';
import { Camiao } from '../acontece/camiao.js';
import { Kalema, Mare } from '../acontece/kalema.js';
import { ChaoMare } from '../acontece/telhados.js';
import { Infiltrado } from '../acontece/infiltrado.js';
import { Geradores } from '../acontece/geradores.js';
import { Festao } from '../acontece/festao.js';
import { Carnaval } from '../acontece/carnaval.js';

const $ = s => document.querySelector(s), { hypot, round, floor, min, max, abs, sin, cos, sqrt, atan2, PI } = Math, VAGA = 120000, AVISO = 60000, FICA = 16000, antes = e => e.k === 'ano' ? 600000 : AVISO;
const CARA = { cabaz: ['saco', '#ffc93c'], dobro: ['medalha', '#7fe3a0'], festa: ['musica', '#ff8460'], apagao: ['lanterna', '#bdeef4'], chuva: ['paraquedas', '#ffc93c'], corrida: ['carro', '#ffb070'], modo: ['nitro', '#d9b8ff'], carrinha: ['van', '#ffd75e'], mala: ['mochila', '#7fdcea'], bola: ['pontape', '#a5e07a'], ano: ['fogos', '#ffd75e'], meta: ['setas', '#ffb52e'], buzio: ['ajuda', '#ffcf4a'], quente: ['mochila', '#ff8a4c'], procurado: ['alvo', '#ff6a5a'], camiao: ['van', '#a9c7d6'], kalema: ['mergulha', '#6fd3e8'], mare: ['mergulha', '#7fe0d0'], infiltrado: ['mochila', '#c9a6ff'], geradores: ['lanterna', '#ffe27a'], festao: ['musica', '#ff7ab8'], carnaval: ['estrela', '#ffd23f'] }, SIMB = { corrida: 'bandeira', carrinha: 'van', mala: 'alvo', bola: 'bola', ano: 'estrela', meta: 'bandeira', quente: 'saco', procurado: 'alvo', camiao: 'van', kalema: 'estrela', mare: 'estrela', infiltrado: 'saco', geradores: 'alvo', festao: 'estrela', carnaval: 'estrela' }, PESO = { ano: -1, mare: 0, infiltrado: 0, geradores: 0, festao: 0, carnaval: 0, kalema: 0, meta: 0, buzio: 0, quente: 0, procurado: 0, camiao: 0, cabaz: 0, festa: 0, corrida: 0, chuva: 0, carrinha: 0, mala: 0, bola: 0, modo: 1, dobro: 1, apagao: 2 };
// Regras de que vale a pena avisar quem está a jogar: as que mudam o que se pode fazer. O resto vê-se
const AVISA = new Set([...Object.keys(NORMAL), 'policia', 'kz', 'fogo', 'texto']), CALA = new Set(['auto', 'leve', 'cabe', 'bots']);
const DIZ = { meta: 'Aparece uma meta algures na cidade e corre toda a gente para lá, como puder.', buzio: 'Há um búzio de ouro escondido. As pistas vão ficando mais fáceis.', quente: 'Uma mala que dá kumbu a cada segundo a quem a tiver na mão.', procurado: 'Uma pessoa oferece-se para ser o alvo e a cidade inteira vai atrás dela.', camiao: 'Um camião cheio de kumbu às voltas ao bairro. Façam-no parar!', kalema: 'O mar foge da baía e deixa o fundo à mostra. Depois volta.', mare: 'A água sobe pela Boavista e só se salva quem estiver no alto.', infiltrado: 'Uma mala de kumbu a caminho da Fortaleza, e alguém do grupo é traidor.', geradores: 'A banda às escuras: uns ligam geradores, outros caçam-nos de lanterna.', festao: 'Som, luzes e gente na Marginal. Quanto mais gente dança, maior fica a festa.', carnaval: 'Três grupos desfilam na Marginal e a banda vota no melhor.' };
const grande = t => t[0].toUpperCase() + t.slice(1);
const CSS = `
#evento{position:relative;justify-self:end;display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:0 9px;width:238px;margin-top:9px;padding:7px 11px 7px 9px;border:0;border-radius:12px;background:rgba(13,34,44,.93);color:var(--salt);font:700 17px/1.12 var(--ui);text-align:left;text-shadow:none;letter-spacing:0;pointer-events:auto;cursor:pointer}#evento[hidden]{display:none}
#evento i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--c);color:var(--ink)}#evento i .ic{width:19px;height:19px}#evento div{min-width:0}#evento b,#evento small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#evento b{font-weight:800}#evento small{font-size:15px;font-weight:500;color:#bdeef4}
#evento em{display:grid;justify-items:end;gap:3px;font-style:normal;font-variant-numeric:tabular-nums;font-size:18px;font-weight:800}#evento kbd{font:800 12.5px/1.3 var(--ui);background:var(--salt);color:var(--ink);border-radius:3px;padding:0 6px}
@media (max-height:620px),(max-width:1000px){#evento{width:200px;margin-top:6px;font-size:15.5px}}#hud:has(#frases:not([hidden])) #evento{visibility:hidden}
.toque #evento{order:1;width:auto;grid-template-columns:auto auto;gap:0 6px;margin:0;padding:3px 11px 3px 4px;border-radius:99px;background:rgba(14,20,24,.62);box-shadow:inset 0 0 0 1.5px var(--c);font-size:15.5px}.toque #evento::after{content:"";position:absolute;inset:-10px -4px}.toque #evento i{width:23px;height:23px}.toque #evento i .ic{width:15px;height:15px}.toque #evento em{font-size:15.5px}.toque #evento div,.toque #evento kbd{display:none}.toque #evento.novo{grid-template-columns:auto auto auto}.toque #evento.novo div{display:block}.toque #evento small{display:none}.toque #evento.diz{grid-template-columns:auto auto auto}.toque #evento.diz div,.toque #evento.diz small{display:block}.toque #evento.diz b{display:none}.toque #evento.diz small{font-size:15.5px;font-weight:800;color:var(--c)}
.gentes .acontece{grid-column:1/-1;display:grid;gap:9px}.acontece .agora{display:grid;grid-template-columns:52px 1fr auto;align-items:start;gap:4px 14px;padding:13px 15px;border-radius:12px;background:rgba(13,34,44,.88);text-align:left}.acontece .agora>i{grid-row:span 2;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--c);color:var(--ink)}.acontece .agora>i .ic{width:31px;height:31px}
.acontece strong{display:block;font-size:22px;line-height:1.1;font-weight:800}.acontece .agora>em{font:800 24px/1.1 var(--ui);font-style:normal;font-variant-numeric:tabular-nums;text-align:right}.acontece .agora>em small{display:block;font-size:14px;font-weight:500;opacity:.85}.acontece small.onde{display:block;margin-top:2px;font-size:17px;color:#bdeef4}.acontece .txt{grid-column:2/-1;margin:3px 0 0;font-size:17px;line-height:1.3;max-width:78ch;text-wrap:pretty}.acontece .txt b{color:#ffe0c2}
.acontece nav{grid-column:2/-1;margin-top:7px}.acontece nav:empty{display:none}.acontece .vem{margin:0;padding:0 3px;font-size:16.5px;line-height:1.3;text-align:left;opacity:.92}
.toque .acontece{gap:7px}.toque .acontece .agora{grid-template-columns:38px 1fr auto;gap:2px 11px;padding:9px 12px}.toque .acontece .agora>i{width:38px;height:38px}.toque .acontece .agora>i .ic{width:22px;height:22px}.toque .acontece strong{font-size:18px}.toque .acontece .agora>em{font-size:19px}.toque .acontece small.onde,.toque .acontece .txt,.toque .acontece .vem{font-size:14.5px}.toque .acontece .txt,.toque .acontece nav{grid-column:1/-1}`;

// ---------- Caça ao kumbu ----------
// De dois em dois minutos caem maços à volta do sítio, onde se chegue a pé. O que um apanha some para todos: cada um manda aos outros a conta
// do que já foi (um número com um bit por maço), junta à sua o que os outros dizem e volta a mandá-la. Com mais gente a apanhar, a vaga seguinte
// não espera pelo relógio
class Caca {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.cedo = true; this.vaga = -1; this.mask = 0; this.k = 0; this.s = o?.s | 0; this.L = []; this.antes = o; this.tv = this.tm = 0; this.ult = floor((e.t1 - e.t0 - 30000) / VAGA); }
  get todos() { return this.L.filter(p => p && !(this.mask >> p.k & 1)).length; }
  get cheia() { return this.k >= this.e.q; }
  // A vaga que manda o relógio, e quantas à frente dele se pode ir: uma por cada pessoa a mais que já tenha apanhado alguma coisa
  get hora() { return max(0, min(this.ult, floor((this.g.comum.agora - this.e.t0) / VAGA))); }
  get folga() { return min(6, this.M.quadro().length + (this.s ? 1 : 0) - 1); }
  get vem() { return this.vaga < this.hora + this.folga && this.g.comum.agora < this.e.t1 - 32000; }
  abre(v) { this.limpa(); this.vaga = v; this.k = 0; this.L = []; this.tv = 0; this.mask = this.antes?.v === v ? this.antes.m : 0; if (this.antes && this.antes.v <= v) this.antes = null; }
  // Um por imagem, para não prender o jogo
  cai(k) { const e = this.e, h = (this.h + this.vaga * 977) | 0; for (let j = 0; j < 6; j++) { const a = acaso(h, k * 16 + j * 2) * 6.28319, r = 14 + sqrt(acaso(h, k * 16 + j * 2 + 1)) * 114, p = this.C.ponto(e.x + sin(a) * r, e.z + cos(a) * r, 16); if (p && this.L.every(q => !q || hypot(q.x - p.x, q.z - p.z) > (j > 3 ? 3 : 6))) return { ...p, k }; } return null; }
  limpa() { this.X?.limpa(); this.X = null; for (let k = 0; k < 30; k++) this.g.n.marca('kumbu:' + k); }
  pronta() { const L = this.L.filter(p => p && !(this.mask >> p.k & 1)); if (!L.length) return; this.X = new Espalhados(this.g, L); for (const p of L) this.g.n.marca('kumbu:' + p.k, { x: p.x, z: p.z, nome: 'Maço de kumbu', cor: '#ffc93c', letra: '•', longe: 45 }); this.tm = 0; }
  some(k) { this.X?.tira(k); this.g.n.marca('kumbu:' + k); this.tm = 0; }
  // No mapa pequeno só os três mais perto ficam presos à borda; os outros aparecem quando se chega ao pé
  mapa(P) { const g = this.g, L = this.L.filter(p => p && !(this.mask >> p.k & 1)).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z)); L.forEach((p, i) => { const m = g.marcas.get('kumbu:' + p.k); if (m) m.longe = i < 3 ? 170 : 45; }); }
  update(dt) {
    const g = this.g, e = this.e, J = g.player, cod = this.M.cod, T = g.comum.agora; if (!this.C) { this.C = new Chao(g.city, e.x, e.z, 152); return; } if (T < e.t0) return; const outros = [...g.rede.amigos.values()].map(a => [a, a.ev]).filter(([, v]) => v?.[0] === cod && v[4] === 2);
    let v = max(this.vaga, this.hora); for (const [, o] of outros) if (o[1] > v && o[1] <= this.hora + 6) v = o[1]; if (v !== this.vaga) this.abre(v); if (!this.cheia) { this.L[this.k] = this.cai(this.k); if (++this.k === e.q) this.pronta(); return; }
    let muda = false; for (const [a, o] of outros) { const novo = o[1] === this.vaga ? o[2] & ~this.mask : 0; if (!novo) continue; muda = true; this.mask |= novo; for (const p of this.L) if (p && novo >> p.k & 1) { this.some(p.k); if (hypot(p.x - a.pos.x, p.z - a.pos.z) < 12 && hypot(p.x - J.pos.x, p.z - J.pos.z) < 45) g.fx.dust?.({ x: p.x, y: p.y + 0.3, z: p.z }, 2); } } if (muda) this.M.manda();
    if (!this.todos) { if (this.vem && (this.tv += dt) > 8) { this.abre(this.vaga + 1); this.M.manda(); } return; } if ((this.tm -= dt) < 0) { this.tm = 0.5; this.mapa(g.focus); }
    if (g.n.dentro || J.st === 'rag' || g.dying || g.cut) return; const c = J.car, P = c ? c.pos : J.pos, R = c ? 3.1 : 1.8; for (const p of this.L) if (p && !(this.mask >> p.k & 1) && abs(p.x - P.x) < R && abs(p.z - P.z) < R && hypot(p.x - P.x, p.z - P.z) < R && abs(p.y - P.y) < 2.8) this.apanha(p);
  }
  apanha(p) { const g = this.g; this.mask |= 1 << p.k; this.s++; this.some(p.k); g.n.recebe(this.e.kz, '', true); tilinta(g); g.fx.dust?.({ x: p.x, y: p.y + 0.3, z: p.z }, 2); this.M.manda(); }
  get estado() { return [this.vaga, this.mask, this.s, 2]; }
  get resta() { const T = this.g.comum.agora; return this.todos || !this.cheia ? this.e.t1 : this.vem ? T + max(0, 8 - this.tv) * 1000 : this.vaga < this.ult ? this.e.t0 + (this.vaga + 1) * VAGA : 0; }
  // O que diz a segunda linha da etiqueta
  sub(d) { const s = this.s ? `${this.M.lugarDe(this.s)}${macos(this.s)}` : ''; if (this.cheia && !this.todos) return this.resta ? `${s || 'Já foi tudo'} · mais em ${conta(this.resta - this.g.comum.agora)}` : s || 'Já foi tudo apanhado'; return [s, d > 170 ? this.M.fica(d) : `${this.todos === 1 ? 'falta' : 'faltam'} ${this.todos}`].filter(Boolean).join(' · '); }
  get txt() { const e = this.e; return `Há maços de kumbu à volta, com uma luz amarela por cima. Cada um vale ${fmtKz(e.kz)}; quem apanhar mais leva outros ${fmtKz(e.kz * 5)}.`; }
  nota(s) { return macos(s); } get premio() { return this.e.kz * 5; }
  tira() { this.limpa(); }
}

// ---------- Festa de rua ----------
// Um DJ com as colunas na rua e uma roda à volta. Quem lá vai dança à vista de todos, cada pessoa no seu lugar; com mais gente da cidade ao pé, rende mais
const RODA = 1.35, FORA = 3.1;
class Festa {
  constructor(M, e, o) {
    this.M = M; this.g = M.g; this.e = e; this.cedo = true; this.s = o?.s | 0; this.pago = o?.p | 0; this.lu = 0; this.ta = 0; const g = this.g, c = g.city; let q = sitioFesta(c, e.x, e.z); if (!q) { const p = c.acha(e.x, e.z, 4.3, 90, 0.4) || { x: e.x, z: e.z }; q = { x: p.x, z: p.z, y: c.ground(p.x, p.z), yaw: 0 }; }
    this.q = q; const yaw = q.yaw; this.c = { id: 5000 + cifra(e.i) % 100000, tipo: 'festarua', T: TIPOS.festarua, x: q.x, y: q.y, z: q.z, yaw, s: sin(yaw), c: cos(yaw), lugar: { viva: null }, pes: [], o: null, partido: -1e9, medo: -1e9, ocupada: true }; this.meio = this.em(0, 4.2); this.chega = this.em(0, 9.4);
    g.n.lugar({ id: 'festa:danca', x: this.meio.x, z: this.meio.z, r: 4.2, tecla: 'G', texto: 'Dançar na roda', quando: () => !g.n.act && !g.player.car && !!this.c.viva && g.comum.agora >= e.t0 && g.comum.agora < e.t1 - 8000, faz: () => this.danca() });
  }
  em(a, b) { const c = this.c; return { x: c.x + a * c.c + b * c.s, z: c.z - a * c.s + b * c.c }; }
  // Quem salta para cá aparece à entrada da roda, não em cima de quem dança
  fora(x, z) { const c = this.c, u = x - c.x, v = z - c.z, a = u * c.c - v * c.s, b = u * c.s + v * c.c; return abs(a) < 4 && b < 7.9 && b > -1.8; }
  update(dt) {
    const g = this.g, C = g.n.m.gente?.cenas, c = this.c, P = g.focus, T = g.comum.agora; if (!C || C.gen || g.n.dentro) return; const d = hypot(c.x - P.x, c.z - P.z); if (!c.viva && !c.saindo && d < 80 && (T > this.e.t0 || d > 40 || !g.traffic.visible(c.x, c.y + 0.8, c.z))) C.abre(c); else if (c.viva && !c.saindo && !c.m && g.time - c.partido > 25) C.monta(c); if (d < 90 && (this.ta -= dt) < 0) { this.ta = 2; arreda(g, this.q, 3.9, -1.2, 9.8); }
  }
  ao(r = 14) { let k = 0; for (const a of this.g.rede.amigos.values()) if (a.e && hypot(a.pos.x - this.meio.x, a.pos.z - this.meio.z) < r) k++; return k; }
  // Seis lugares à volta de quem está no meio e seis atrás, à entrada. Cada pessoa começa a procurar num diferente, para duas ao mesmo tempo não irem para o mesmo
  sitio(j) { const a = j < 6 ? j * PI / 3 + PI / 6 : (j - 8.5) * 0.36, r = j < 6 ? RODA : FORA + (j & 1) * 0.9; return this.em(sin(a) * r, 4.2 + cos(a) * r); }
  vago() { const g = this.g, J = g.player.pos, A = [...g.rede.amigos.values()], cod = this.M.cod, i0 = cifra(g.rede.eu || 'eu') % 6, livre = j => { const p = this.sitio(j); return !A.some(a => (a.ev?.[0] === cod && a.ev[1] === j + 1) || (a.b?.root.visible && hypot(a.pos.x - p.x, a.pos.z - p.z) < 0.7)); }; for (let k = 0; k < 12; k++) { const j = k < 6 ? (i0 + k) % 6 : 6 + (i0 + k) % 6; if (livre(j)) return j; } return i0; }
  async danca() {
    const g = this.g, n = g.n, c = this.c, L = (c.o || []).map(o => o.e).filter(e => e && !e.gone); if (n.act || !c.viva) return; const outros = this.ao(), j = this.vago(), p = this.sitio(j); this.lu = j + 1; this.M.manda(); let res = null;
    try { res = await dancar(g, { x: p.x, z: p.z, y: this.q.y, cam: c.yaw, arco: 0.24, D: 3.9, genero: c.som?.genero || TIPOS.festarua.sons[c.v], titulo: titulo(this.e), voltas: 8, nivel: n.m.noite?.nivel || 1, onde: [c.x, c.z], publico: { g: L, forca: 0.5, reage: (k, s) => { for (const e of L) if (!e.gone && e.st === 'idle') e.gesto(POSE.aplaude, s || 1.6); } } }); } finally { this.lu = 0; this.M.manda(); } if (!res || res.saiu) return;
    n.m.noite?.fecho(res, '', 0); const v = round(res.nota * 100), kz = res.nota > 0.3 ? round(n.ganho(res.nota * this.e.kz * (1 + 0.25 * min(4, max(outros, this.ao())))) / 50) * 50 : 0; if (kz > this.pago) { n.recebe(kz - this.pago, 'Festa de rua'); this.pago = kz; } if (v > this.s) { this.s = v; this.M.manda(); }
  }
  get estado() { return [this.lu, 0, this.s]; }
  get resta() { return this.e.t1; }
  sub(d) { return d > 40 ? this.M.fica(d) : this.s ? `${this.M.lugarDe(this.s)}${this.s} % no tempo` : `Entra na roda e dança`; }
  get txt() { return `Um DJ pôs as colunas na rua. Dança na roda: quanto melhor, mais ganhas, até ${fmtKz(this.e.kz)}. Com mais gente rende mais.`; }
  nota(s) { return `${s} %`; } get premio() { return 1000; }
  tira() { const C = this.g.n.m.gente?.cenas, c = this.c; this.g.n.tira('festa:danca'); if (c.viva && !c.saindo) C?.parte(c); }
}
const JOGO = { cabaz: Caca, festa: Festa, chuva: Chuva, corrida: Corrida, carrinha: Carrinha, mala: Mala, bola: Penaltis, ano: Ano, meta: Meta, buzio: Buzio, quente: Quente, procurado: Procurado, camiao: Camiao, kalema: Kalema, mare: ChaoMare, infiltrado: Infiltrado, geradores: Geradores, festao: Festao, carnaval: Carnaval };

export default class {
  constructor(g) {
    this.g = g; this.t = 0; this.A = this.J = null; this.cod = 0; this.novoT = 0; this.meus = new Map(); this.quero = ''; const n = g.n; n.estilo('eventos', CSS);
    const p = this.p = el('button'), d = el('div'); p.id = 'evento'; p.type = 'button'; p.hidden = true; d.append(this.nome = el('b'), this.sub = el('small')); const r = el('em'); r.append(this.tempo = el('span'), this.kbd = el('kbd')); p.append(this.ic = el('i'), d, r); p.onclick = () => { if (g.state === 'play') n.m.presentes?.abre(); }; const q = $('#presentes'); if (q) q.before(p); else $('#right').append(p);
    /* o código do acontecimento, dois números dele, os pontos, e o que mais cada um precisar */ n.recebeDe('ev', (a, x) => { a.ev = Array.isArray(x) && x.length > 3 && x.every(v => Number.isFinite(v)) ? [x[0], x[1], x[2] | 0, clamp(round(x[3]), 0, 9999), ...x.slice(4, 14)] : null; });
    n.dica({ id: 'eventos', grupo: 'Amigos', titulo: 'O que está a acontecer', txt: 'Há sempre qualquer coisa a acontecer na cidade. <b>K</b> mostra o que é e leva-te lá.', toque: 'Há sempre qualquer coisa a acontecer na cidade. Toca na etiqueta, ao pé do dinheiro.', quando: () => !!this.A && g.comum.agora > this.A.t0 + 20000 && g.time - (g.rede.chegou || 0) > 60 });
  }
  guarda() { const e = this.A, J = this.J; return e && J && (J.s || J.mask) ? { i: e.i, v: J.vaga | 0, m: J.mask | 0, s: J.s, p: J.pago | 0 } : null; }
  carrega(o) { this.meu = o && typeof o.i === 'string' ? o : null; }

  // ---------- Qual é o acontecimento que conta ----------
  // Um de cada vez: o que se escolheu na lista (K), ou primeiro aqueles em que se participa. Um minuto antes já se anuncia (a passagem de ano, dez)
  escolhe() { const C = this.g.comum, T = C.agora, L = C.programa.filter(e => e.t1 > T), V = L.filter(e => e.t0 <= T).sort((a, b) => PESO[a.k] - PESO[b.k] || a.t0 - b.t0); return V.find(e => e.i === this.quero) || (this.J?.s || this.g.n.act ? V.find(e => e.i === this.A?.i) : null) || V[0] || L.find(e => e.t0 > T && e.t0 - T < antes(e)) || null; }
  onde(e) { return this.J?.q || (e.x === null ? null : e); }
  dist(e = this.A) { const o = e && this.onde(e), F = this.g.focus; return o ? hypot(o.x - F.x, o.z - F.z) : 0; }
  // O nome do sítio; o que anda (a carrinha) diz por onde vai agora
  lugar(e) { const o = e.i === this.A?.i && this.J?.movel && this.J.q || e; return o.x === null ? '' : grande(com('em', this.g.rede.lugar(o.x, o.z))); }
  fica(d) { return [this.lugar(this.A), d > 40 && longe(d)].filter(Boolean).join(' · '); }
  troca(e) {
    const g = this.g, n = g.n; if (this.A) { if (e && g.comum.agora < this.A.t1 && g.comum.programa.some(p => p.i === this.A.i)) this.guardaJ(); else this.fecha(); } this.A = e; this.cod = e ? cifra(e.i) % 1e6 : 0; this.comecou = false; if (!e) return; const K = JOGO[e.k]; if (K) { this.J = new K(this, e, this.meus.get(e.i) || (this.meu?.i === e.i ? this.meu : null)); if (this.J.s) this.manda(); }
    const [ic, c] = CARA[e.k]; this.ic.innerHTML = icone(ic); this.p.style.setProperty('--c', c); this.nome.textContent = titulo(e); this.p.setAttribute('aria-label', `${titulo(e)}. Ver o que se passa`); this.marcaJ(); this.chama();
  }
  // Trocou por outro que está a acontecer ao mesmo tempo: o que já se fez neste fica guardado para quando se voltar
  guardaJ() { const J = this.J, o = this.guarda(); if (o) { this.meus.set(o.i, o); if (this.meus.size > 8) this.meus.delete(this.meus.keys().next().value); } this.A = this.J = null; J?.tira(); this.g.n.tira('evento'); this.g.n.poe('ev', null); }
  // Quer este: passa a ser o que conta
  vai(e) { this.quero = e.i; if (e.i !== this.A?.i) this.troca(e); this.J?.entra?.(); }
  // «2.º · », quando há mais gente com pontos
  lugarDe(s) { const L = this.quadro(); return s && L.length ? `${1 + L.filter(p => p.s > s).length}.º · ` : ''; }
  // O sítio no mapa: a corrida só sabe onde é a partida depois de marcar as ruas
  marcaJ() { const e = this.A, o = e && this.onde(e); if (o && e.k !== 'apagao') this.g.n.marca('evento', { x: o.x, z: o.z, nome: titulo(e), cor: CARA[e.k][1], letra: e.k === 'festa' ? '♪' : 'K', simb: SIMB[e.k], longe: 4000 }); }
  // Carros emprestados que ficaram para trás: vão-se embora quando ninguém está a olhar
  sobra(v) { (this.velhos ||= []).push(v); }
  arruma() { const g = this.g, F = g.focus; if (this.velhos?.length) this.velhos = this.velhos.filter(v => { if (v.removed) return false; const P = v.pos, d = hypot(P.x - F.x, P.z - F.z); if (v.driver === 'player' || g.player.car === v || d < 35 || (d < 130 && g.traffic.visible(P.x, P.y + 0.8, P.z))) return true; v.remove(); return false; }); }
  // Em letra grande, no cimo do ecrã (js/anuncio.js). Sem ele, uma linha como as outras
  anuncia(o) { const N = this.g.avisos?.anuncio; if (N) N.poe({ i: 'aviso', som: () => this.g.audio.ui?.(1), ...o }); else this.g.hud.toast(`${o.t}: ${o.txt}`); }
  get ir() { return TEL ? 'Toca na etiqueta para lá chegares.' : `Carrega em ${this.g.input.cm?.diz?.('KeyK') || 'K'} para lá chegares.`; }
  // Começou agora: o que é, onde e como lá chegar. A meio de uma missão não se diz nada: fica a etiqueta
  abre(e) {
    const g = this.g; if (g.missions.run) return; const [ic, cor] = CARA[e.k], d = this.dist(e), sitio = e.x === null || e.k === 'apagao' ? '' : `${this.lugar(e)}${d > 60 ? `, a ${longe(d)}` : ', aqui ao pé'}.`, ir = !sitio || d < 160 ? '' : this.ir;
    this.anuncia({ t: titulo(e), txt: this.J?.anuncio || [sitio, this.texto(e).match(/^.+?[.!?](?=\s|$)/)?.[0] || '', ir].filter(Boolean).join(' '), i: ic, cor, gr: 'evento' });
  }
  // No telemóvel a etiqueta mostra o nome uns segundos e depois encolhe
  chama() { this.novoT = this.g.time + 7; this.g.audio.ui?.(1); }
  // Acabou (ou mudou): quem participou fica a saber como ficou, dois segundos depois, para chegar a conta dos outros
  fecha() {
    const g = this.g, e = this.A, J = this.J, cod = this.cod; this.A = this.J = null; this.quero = ''; g.n.tira('evento'); J?.tira(); if (!J?.s) { g.n.poe('ev', null); return; } const s = J.s; g.n.poe('ev', [cod, ...J.estado]); if (e.k === 'mala' || e.k === 'quente' || e.k === 'buzio' || (s > 2 && (e.k === 'cabaz' || e.k === 'chuva' || e.k === 'carrinha'))) g.n.m.gente?.reac.foi('kumbu');
    g.n.daqui(2.2, () => { const L = this.quadro(cod), k = 1 + L.filter(p => p.s > s).length, ha = L.length + 1, um = k === 1 && ha > 1; if (um) g.n.recebe(J.premio, 'Primeiro lugar'); if (g.state === 'play' && !g.cut) g.hud.banner(titulo(e), ha < 2 ? J.nota(s) : um ? `1.º lugar em ${ha} · ${J.nota(s)}` : `${k}.º lugar em ${ha} · Ganhou ${L[0].nome}, com ${J.nota(L[0].s)}`, 'bom'); });
    g.n.daqui(FICA / 1000, () => { if (!this.J?.s) g.n.poe('ev', null); });
  }
  larga() { const J = this.J; if (this.A) { this.meu = this.guarda(); this.A = this.J = null; this.cod = 0; J?.tira(); this.g.n.tira('evento'); this.g.n.poe('ev', null); } this.p.hidden = true; }
  manda() { const J = this.J; if (J) this.g.n.poe('ev', [this.cod, ...J.estado]); }
  // Os outros que estão nisto, com o que já fizeram
  quadro(cod = this.cod) { const L = []; for (const a of this.g.rede.amigos.values()) if (a.ev?.[0] === cod && a.ev[3] > 0) L.push({ nome: a.nome, s: a.ev[3] }); return L.sort((a, b) => b.s - a.s); }

  // O palco, os drones e o fogo da passagem de ano são para a cidade toda, esteja cada um a fazer o que estiver. Preparam-se um minuto antes
  noite(dt) { const C = this.g.comum, T = C.agora, a = C.on ? C.programa.find(e => e.k === 'ano' && e.t1 > T && e.t0 - T < AVISO) : null; let S = this.show; if (S && (!C.on || (a && a.i !== S.e.i))) { S.tira(); S = this.show = null; } if (!S && a) S = this.show = new Espectaculo(this.g, a); if (!S) return; if (a) S.e = a; if (!S.update(dt, !!a)) { S.tira(); this.show = null; } }
  // O mar que foge e volta também é para a cidade toda
  mar(dt) { const C = this.g.comum, T = C.agora, e = C.on ? C.programa.find(e => e.k === 'kalema' && e.t0 <= T && e.t1 > T) : null; let S = this.mare; if (!S && !e) return; if (!S) S = this.mare = new Mare(this.g, e); if (e) S.e = e; if (!S.update(dt, !!e)) { S.tira(); this.mare = null; } }
  update(dt) {
    this.noite(dt); this.mar(dt); const g = this.g, C = g.comum; if (!C.on) { this.rk = this.ra = undefined; if (this.A || !this.p.hidden) this.larga(); return; } const J = this.J; if (J && (C.agora >= this.A.t0 || J.cedo)) J.update(dt);
    if ((this.t -= dt) > 0) return; this.t = 0.25; const e = this.escolhe(); if (e?.i !== this.A?.i) this.troca(e); this.pinta(); this.arruma(); this.avisaRegras();
  }
  // Uma linha quando as regras mudam (ou à chegada, se já houver alguma), e nunca a meio de uma cena ou de uma missão
  avisaRegras() {
    const g = this.g, R = g.comum.fixas, K = Object.keys(R).filter(k => AVISA.has(k)).sort(), t = K.map(k => k + R[k]).join(); if (t === this.rk) return; const a = this.ra; if (a === undefined ? g.time - (g.rede.chegou || 0) < 9 : false) return; if (g.state !== 'play' || g.cut || g.missions.run || g.n.falando || g.dying) return;
    this.rk = t; this.ra = Object.fromEntries(K.map(k => [k, R[k]])); const novas = K.filter(k => a?.[k] !== R[k]), D = dizRegras(Object.fromEntries(novas.map(k => [k, R[k]]))).slice(0, 4); if (D.length) this.anuncia({ t: a === undefined ? 'Regras de agora' : D.length > 1 ? 'Regras novas' : 'Regra nova', txt: grande(junta(D)) + '.', gr: 'regras' }); else if (a && !K.length && Object.keys(a).length) this.anuncia({ t: 'Regras', txt: 'As regras voltaram ao normal.', gr: 'regras' });
  }
  // Todas as que estão postas, para a lista (K)
  regras() { const R = this.g.comum.fixas, D = dizRegras(Object.fromEntries(Object.keys(R).filter(k => !CALA.has(k)).map(k => [k, R[k]]))); return D.length ? `Regras de agora: ${junta(D)}.` : ''; }
  pinta() {
    const e = this.A, p = this.p, g = this.g; if (p.hidden === !!e) p.hidden = !e; if (!e) return; const T = g.comum.agora, ja = T >= e.t0, d = this.dist(); if (ja && !this.comecou) { this.comecou = true; if (T - e.t0 < 5000) { this.chama(); this.abre(e); } }
    const v = g.time < this.novoT, u = TEL && ja && !v ? this.J?.curto || '' : '', t = conta((ja ? this.J?.resta || e.t1 : e.t0) - T), s = u || !ja ? u || 'Está quase a começar' : this.J ? this.J.sub(d) : e.k === 'dobro' ? 'Missões e biscates' : e.k === 'modo' ? grande(dizRegras(e.R).join(' · ')) : this.fica(d); if (this.tempo.textContent !== t) this.tempo.textContent = t; if (this.sub.textContent !== s) this.sub.textContent = s; if (p.classList.contains('diz') !== !!u) p.classList.toggle('diz', !!u); if (p.classList.contains('novo') !== v) p.classList.toggle('novo', v); if (!TEL) { const k = g.input.cm?.diz?.('KeyK') || 'K'; if (this.kbd.textContent !== k) this.kbd.textContent = k; }
  }

  // ---------- No cimo da lista de quem está na cidade ----------
  texto(e) { return (this.J && e.i === this.A?.i ? this.J.txt : e.k === 'dobro' ? `Até acabar, missões, biscates, corridas e danças rendem ${e.kz === 2 ? 'o dobro' : `${String(e.kz).replace('.', ',')} vezes mais`}.` : e.k === 'apagao' ? 'A rua fica às escuras até a luz voltar.' : e.k === 'modo' ? `Até acabar, para todos: ${junta(dizRegras(e.R))}.` : e.k === 'chuva' ? 'Cai dinheiro do céu, de paraquedas. É só andar na rua e apanhar.' : e.k === 'corrida' ? 'Uma volta às ruas, contra o relógio e contra quem lá estiver.' : e.k === 'festa' ? 'Um DJ na rua e uma roda para dançar.' : e.k === 'carrinha' ? 'Uma carrinha de valores com a porta aberta, a perder maços pelo caminho.' : e.k === 'mala' ? 'Malas de kumbu escondidas à volta. O telefone apita ao pé delas.' : e.k === 'bola' ? 'Uma baliza na rua e cinco chutos para cada um.' : e.k === 'ano' ? 'Palco, kuduro, contagem decrescente e fogo de artifício sobre a baía.' : DIZ[e.k] ? DIZ[e.k] : 'Maços de kumbu na rua, para quem chegar primeiro.').replace(/ Kz/g, '\u00a0Kz'); }
  quais() { const C = this.g.comum, T = C.agora; return C.programa.filter(e => e.t1 > T).slice(0, 3).map(e => e.i + (e.t0 <= T ? 1 : 0)).join(); }
  cartao(h) { this.h = h; if (!this.g.comum.on) { this.C = null; return null; } const c = this.C = el('div', 'acontece'); this.monta(); return c; }
  monta() {
    const g = this.g, C = g.comum, T = C.agora, c = this.C, L = C.programa.filter(e => e.t1 > T), V = L.filter(e => e.t0 <= T).sort((a, b) => PESO[a.k] - PESO[b.k]).slice(0, 2), S = L.filter(e => e.t0 > T).slice(0, 2); this.k = this.quais(); c.textContent = ''; this.vivosEl = [];
    for (const e of V) {
      const b = el('div', 'agora'), i = el('i'), t = el('div'), [ic, cor] = CARA[e.k], tempo = el('em'), s = el('span'), onde = el('small', 'onde'), txt = el('p', 'txt'), nav = el('nav'), o = e.i === this.A?.i ? this.onde(e) : e.x === null ? null : e; b.style.setProperty('--c', cor); i.innerHTML = icone(ic); t.append(el('strong', '', titulo(e)), onde); const q = el('small', '', 'para acabar'); tempo.append(s, q); b.append(i, t, tempo, txt, nav);
      const bt = (t, f, k = '') => { const b = el('button', k, t); b.type = 'button'; b.onclick = f; nav.append(b); }, Je = e.i === this.A?.i ? this.J : null; for (const x of Je?.botoes || []) bt(x.t, () => { g.n.fechaTudo(); g.resume(); x.f(); }, 'go');
      if (o && e.k !== 'apagao') { if (!Je?.semIr) bt('Ir já para lá', () => { this.vai(e); const J = this.J, p = J?.chega || J?.q || o; g.n.fechaTudo(); g.resume(); g.rede.salta(p.x, p.z, g.rede.lugar(p.x, p.z), typeof J?.fora === 'function' ? (x, z) => J.fora(x, z) : null, J?.olha || J?.q || o); }, 'go'); bt('Marcar no mapa', () => { this.vai(e); const p = this.onde(e) || o; g.n.fechaTudo(); g.resume(); g.userGoal(p.x, p.z); }); } c.append(b); this.vivosEl.push({ e, s, q, onde, txt });
    }
    this.vem = el('p', 'vem'); if (S.length) c.append(this.vem); { /* nos dias antes, quando é a passagem de ano */ const v = C.vesperas; if (v && !S.some(e => e.k === 'ano')) c.append(el('p', 'vem', `${grande(v.dia)}, às 23h30 de Luanda: passagem de ano na Marginal, com kuduro e fogo de artifício.`)); } this.reg = el('p', 'vem'); c.append(this.reg); { const U = g.avisos?.anuncio?.ultimo; if (U?.txt && Date.now() - U.em < 900000) c.append(el('p', 'vem', `Último aviso: ${U.t ? U.t + '. ' : ''}${U.txt}`)); } this.S = S; this.poe();
  }
  poe() {
    const g = this.g, T = g.comum.agora, muda = (e, t) => { if (e.textContent !== t) e.textContent = t; }; for (const { e, s, q, onde, txt } of this.vivosEl) { const M0 = e.k === 'ano' ? badalada(e) : 0, vem = M0 > T; muda(s, conta((vem ? M0 : e.t1) - T)); muda(q, vem ? 'para a meia-noite' : 'para acabar'); const d = this.dist(e), eu = e.i === this.A?.i && this.J?.s, Q = e.i === this.A?.i && this.J ? [...this.quadro(), ...(eu ? [{ nome: 'tu', s: eu }] : [])].sort((a, b) => b.s - a.s).slice(0, 4) : []; muda(onde, e.x === null ? 'Em toda a cidade' : `${this.lugar(e)}${d > 40 ? ` · a ${longe(d)}` : ' · aqui ao pé'}`); const t = this.texto(e) + (Q.length ? `\n${Q.map((p, i) => `${i + 1}.º ${p.nome}, ${this.J.nota(p.s)}`).join(' · ')}` : ''); if (txt.t !== t) { txt.t = t; const [a, b] = t.split('\n'); txt.textContent = a; if (b) txt.append(el('br'), el('b', '', b)); } }
    const r = this.regras(); muda(this.reg, r); if (this.reg.hidden !== !r) this.reg.hidden = !r;
    if (this.S.length) muda(this.vem, 'A seguir: ' + this.S.map(e => { const m = max(1, round((e.t0 - T) / 60000)); return `${titulo(e)}${e.x === null ? '' : ` ${com('em', g.rede.lugar(e.x, e.z))}`}, ${m > 90 ? `às ${new Date(e.t0 + 36e5).toISOString().slice(11, 16).replace(':', 'h')}` : `daqui a ${m} ${m === 1 ? 'minuto' : 'minutos'}`}`; }).join('. Depois: ') + '.');
  }
  actualiza() { if (!this.C?.isConnected) return; if (this.quais() !== this.k) this.monta(); else this.poe(); }
}
