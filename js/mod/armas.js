// Armas na mão de quem joga: o que se tem, apontar, disparar, recuo, recarga, colete, o que se apanha do chão, e o que a
// rua e a polícia fazem quando as vêem. As peças estão em js/armas: lista (dados), modelos (desenho), mao (corpo),
// balas (tiros), homens (gente armada), atirar (pedras, petardos e fumo), roda (escolher) e loja (comprar e licença).
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { clamp, damp, wrapAngle } from '../util.js';
import { veste } from '../icones.js';
import { LISTA, ARMA, MUNICAO, COLETES, BLINDAGEM, ACESSORIOS, ACEITA, comX, deFogo } from '../armas/lista.js';
import { monta, colete, icone } from '../armas/modelos.js';
import { NaMao } from '../armas/mao.js';
import { Balas } from '../armas/balas.js';
import { Homens } from '../armas/homens.js';
import { Atirar } from '../armas/atirar.js';
import { Roda } from '../armas/roda.js';
import { Loja } from '../armas/loja.js';
import { Caixas } from '../armas/caixas.js';
import { Abrigo } from '../armas/abrigo.js';
import { tela } from '../tela.js';
const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], t1 = V(), t2 = V(), O = V(), D = V();
const TIPOS = Object.keys(MUNICAO), MAX = Object.fromEntries(TIPOS.map(t => [t, MUNICAO[t].max]));
// Armas que se disparam da janela de um carro
const JANELA = a => a.grupo === 2 || a.grupo === 3;
const FALA = {
  guarda: ['Ei! Guarda lá essa arma!', 'Que é isso na mão? Guarda já!', 'Arma à vista não! Guarda isso.'], medo: ['Calma, calma! Não dispares!', 'Aiué, não me faças mal!', 'Leva tudo, só não dispares!', 'Mô kota, por favor!'],
};
const CSS = `#arma{position:absolute;right:22px;bottom:22px;display:grid;grid-template-columns:auto auto;justify-items:end;align-items:baseline;column-gap:9px;font-variant-numeric:tabular-nums}
#arma .des{grid-column:1/3;height:62px}#arma .des canvas{height:62px;width:auto;display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.65))}#arma b{font-size:40px;line-height:.95;font-weight:800}#arma i{font-style:normal;font-size:22px;font-weight:600;opacity:.85;min-width:34px;text-align:left}#arma small{grid-column:1/3;font-size:16px;font-weight:600}
#arma.pouca b{color:#ffb08e}#arma.vazia b{color:#ff7a4a}#hud:has(#gauge:not([hidden])) #arma{right:214px}
#co b{background:#9fb4c4}
#mira{position:absolute;left:50%;top:50%;width:0;height:0;--a:9px;color:#f7f1e3;opacity:.95}#mira i{position:absolute;background:currentColor;box-shadow:0 0 0 1px rgba(28,20,16,.6);border-radius:1px}
#mira i:nth-child(1){left:calc(-1*var(--a) - 10px);top:-1px;width:10px;height:2px}#mira i:nth-child(2){left:var(--a);top:-1px;width:10px;height:2px}#mira i:nth-child(3){left:-1px;top:var(--a);width:2px;height:8px}
#mira b{position:absolute;left:-2px;top:-2px;width:4px;height:4px;border-radius:50%;background:currentColor;box-shadow:0 0 0 1px rgba(28,20,16,.6)}#mira.gente{color:#ff8a5c}#mira.paz{color:#9fe0a8}#mira.solta b{width:8px;height:8px;left:-4px;top:-4px}#mira.solta i{display:none}
#mira.chumbo::before{content:"";position:absolute;left:calc(-1*var(--a));top:calc(-1*var(--a));width:calc(2*var(--a));height:calc(2*var(--a));border:2px solid currentColor;border-radius:50%;box-sizing:border-box;opacity:.8;filter:drop-shadow(0 0 1px rgba(28,20,16,.9))}#mira.chumbo i{display:none}#mira.cano i,#mira.cano::before{display:none!important}#mira.cano b{width:3px;height:3px;left:-1.5px;top:-1.5px;opacity:.75}
#mira u{position:absolute;left:-13px;top:-13px;width:26px;height:26px;opacity:0;transform:rotate(45deg);background:linear-gradient(currentColor 0 0) 0 50%/8px 2px no-repeat,linear-gradient(currentColor 0 0) 100% 50%/8px 2px no-repeat,linear-gradient(currentColor 0 0) 50% 0/2px 8px no-repeat,linear-gradient(currentColor 0 0) 50% 100%/2px 8px no-repeat;color:#fff}#mira u.toca{animation:acerto .3s ease-out}#mira u.ko{color:#ff5a32}#mira u.cab{color:#ffc93c;background-size:11px 3px,11px 3px,3px 11px,3px 11px;left:-16px;top:-16px;width:32px;height:32px}
#mira.verde{color:#8dff7a}#mira.amarela{color:#ffe14a}#mira.azul{color:#6fe3ff}#mira.rosa{color:#ff8fd8}#mira.so i{display:none}#mira.so b{width:6px;height:6px;left:-3px;top:-3px}#mira.roda::before{content:"";position:absolute;left:calc(-1*var(--a));top:calc(-1*var(--a));width:calc(2*var(--a));height:calc(2*var(--a));border:2px solid currentColor;border-radius:50%;box-sizing:border-box;opacity:.8;filter:drop-shadow(0 0 1px rgba(28,20,16,.9))}#mira.roda i{display:none}
#mira.verm i,#mira.verm::before{display:none!important}#mira.verm b{width:5px;height:5px;left:-2.5px;top:-2.5px;opacity:1;background:#ff3a22;box-shadow:0 0 0 1px rgba(60,4,0,.55),0 0 7px 2px rgba(255,58,34,.75)}#mira.verm.gente b{background:#ff3a22}#mira.longe i,#mira.longe b,#mira.longe::before{opacity:.42}
#mira.tapa i,#mira.tapa::before{opacity:.3}#mira.tapa b{width:13px;height:13px;left:-6.5px;top:-6.5px;border-radius:0;box-shadow:none;opacity:1;transform:rotate(45deg);background:linear-gradient(#ff5a32 0 0) 50%/100% 2.5px no-repeat,linear-gradient(#ff5a32 0 0) 50%/2.5px 100% no-repeat}
#mira s{position:absolute;left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:conic-gradient(#f7f1e3 calc(var(--r,0)*360deg),rgba(28,20,16,.45) 0);-webkit-mask:radial-gradient(circle,transparent 16px,#000 17px);mask:radial-gradient(circle,transparent 16px,#000 17px)}#mira em{position:absolute;left:26px;top:6px;font-style:normal;font-weight:800;font-size:18px;line-height:1;color:#ffb08e;text-shadow:0 1px 3px rgba(28,20,16,.9);font-variant-numeric:tabular-nums}#mira em.zero{color:#ff6a3c}@keyframes acerto{0%{opacity:1;transform:rotate(45deg) scale(1.5)}60%{opacity:1}100%{opacity:0;transform:rotate(45deg) scale(1)}}
#oculo{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,transparent 0 min(39vh,39vw),rgba(6,8,10,.75) calc(min(39vh,39vw) + 1px),#050607 calc(min(39vh,39vw) + 14px))}#oculo i{position:absolute;background:rgba(10,12,14,.85)}#oculo i:nth-child(1){left:calc(50% - min(39vh,39vw));width:calc(2*min(39vh,39vw));top:calc(50% - .5px);height:1px}#oculo i:nth-child(2){top:calc(50% - min(39vh,39vw));height:calc(2*min(39vh,39vw));left:calc(50% - .5px);width:1px}#oculo span{position:absolute;left:calc(50% + min(17vh,17vw));top:calc(50% + min(20vh,20vw));font-size:19px;font-weight:700;font-variant-numeric:tabular-nums}`;

// A loja: uma fachada na Baixa
export function constroi(c) { const f = c.fachada({ perto: [-60, 250], larg: 7, alt: 3.3, max: 420 }); if (!f) { console.warn('armas: sem parede para a loja'); return; } c.portaria(f, { letreiro: 'CASA SAVANA', fundo: '#4f3018', cor: '#f3e6c8', porta: '#5b3a22', aro: '#cfc6b0', montra: true, altura: 0.46, nivel: 2.67 }); c.savana = { ...f.frente }; c.livre?.push([f.frente.x + f.nx * 0.6, f.frente.z + f.nz * 0.6, 1.9]); }

export default class Armas {
  constructor(g) {
    const n = g.n; this.g = g; this.LISTA = LISTA; this.B = new Balas(g); this.M = g.player.mao = new NaMao(g); this.chao = []; this.naMira = null; this.alvoP = V(); this.boca = V(); this.visivel = false; this.ultTiro = this.vistoT = -99; this.zera(); this.H = new Homens(this); this.T = new Atirar(this); this.ecra(); this.roda = new Roda(this); this.loja = new Loja(this); this.caixas = new Caixas(this); this.Ab = new Abrigo(this);
    this.B.aoAcertar = (e, r, z) => this.acertou(r?.efeito === 'ko', z === 'cabeca'); this.B.aoFurar = () => this.acertou(false);
    n.ouve('detido', () => { const x = this.confisca(); if (x) n.daqui(6, () => g.hud.toast('Ficaram-te com as armas na esquadra', 'alerta')); }); n.ouve('morto', () => { this.para(); this.poeColete(0); this.escolhe('maos', 1); }); n.ouve('entrou', () => { if (this.a?.mun || this.a?.assusta) this.escolhe('maos', 1); }); n.ouve('vestiu', () => this.vesteColete()); n.ouve('ko', e => this.H.cai(e));
    n.recebeDe('ar', (a, k) => this.doAmigo(a, k | 0)); n.recebeDe('ti', (a, i, x, y, z) => this.tiroAmigo(a, i | 0, +x, +y, +z), true); n.recebeDe('ex', (a, x, y, z) => this.T.deLonge(a, +x, +y, +z), true); this.dicas(n);
  }
  zera() { this.inv = { maos: 1, chave: 1, pedra: 3 }; this.mag = {}; this.ax = {}; this.mun = Object.fromEntries(TIPOS.map(t => [t, 0])); this.col = { n: 0, v: 0 }; this.lic = 0; this.id = this.ult = 'maos'; this.a = ARMA.maos; this.R = null; this.bloom = this.coice = 0; this.querT = this.prontoT = this.proxT = this.crT = this.sussT = -9; this.miraT = false; }
  guarda() { const q = this.loja.meu || this; return { i: q.inv, m: q.mag, u: q.mun, c: [this.col.n, Math.round(this.col.v)], l: this.lic, x: Object.keys(this.ax).length ? this.ax : undefined, j: this.loja.guarda(), k: this.caixas.guarda() }; }
  carrega(o) {
    this.para(); this.zera(); for (const c of [...this.chao]) this.some(c); if (o && typeof o === 'object') { const N = (v, m) => clamp(Math.round(+v || 0), 0, m); this.inv = { maos: 1 }; for (const id in ACEITA) { const w = N(o.x?.[id], 255) & (ACEITA[id] * 17), t = w & 15, p = w >> 4 & t; if (t) this.ax[id] = t | ((p & 3) === 3 ? p & ~2 : p) << 4; } for (const a of LISTA) { if (a.id !== 'maos' && o.i?.[a.id]) this.inv[a.id] = a.tipo === 'atira' ? N(o.i[a.id], a.max) : 1; if (a.mun && this.inv[a.id]) this.mag[a.id] = N(o.m?.[a.id], this.efe(a.id).pente); } for (const t of TIPOS) this.mun[t] = N(o.u?.[t], MAX[t]); this.lic = N(o.l, 9); const n = N(o.c?.[0], COLETES.length - 1); this.col = { n, v: n ? N(o.c[1], COLETES[n].aguenta) : 0 }; }
    this.vesteColete(); this.escolhe('maos', 1); this.loja.carrega(o?.j); this.caixas.carrega(o?.k); this.pinta(true);
  }
  dicas(n) {
    const D = (id, titulo, txt, toque) => n.dica({ id, titulo, txt, toque, grupo: 'Armas', primeiro: true });
    D('armaRoda', 'As tuas armas', 'Segura <b>Tab</b> para abrir a roda. Um toque em <b>Tab</b> guarda ou tira a arma.', 'Toca no desenho da arma, ao canto, para escolher outra.');
    D('armaAbrigo', 'Cobertura', 'Atrás de um carro ou muro baixo baixas-te sozinho. <b>Botão direito</b> levanta-te para apontar.', 'Atrás de um carro ou muro baixo baixas-te sozinho. <b>Apontar</b> levanta-te.');
    D('armaFogo', 'Arma de fogo', '<b>Botão direito</b> aponta, <b>Clique</b> dispara, <b>R</b> recarrega. Tiros na rua trazem a polícia.', 'Toca em <b>Apontar</b> e depois em <b>Disparar</b>. Tiros na rua trazem a polícia.');
    D('armaVista', 'Arma à vista', 'Se um agente te vir com arma, guarda-a: um toque em <b>Tab</b>.', 'Se um agente te vir com arma, guarda-a: toca no desenho e escolhe Mãos livres.');
    D('armaCerco', 'Agentes armados', 'Guarda a arma e fica parado: deixam de disparar. Um <b>colete</b> aguenta uns tiros.', 'Guarda a arma e fica parado: deixam de disparar e vêm prender-te.');
    D('armaColete', 'Colete', 'A barra cinzenta é o colete. Protege o tronco, mas não a cabeça.'); D('armaAtira', 'De atirar', 'Segura o <b>Botão direito</b> para veres a curva e <b>Clique</b> para atirar.', 'Toca em <b>Apontar</b> para veres a curva e em <b>Atirar</b>.');
    D('armaCarro', 'Pela janela', 'Com pistola na mão, <b>Clique</b> dispara da janela.', 'Com pistola na mão, <b>Disparar</b> atira da janela.');
  }

  // ---------- O que se tem ----------
  get actual() { return this.id; }
  get fogo() { return this.visivel && !!this.a.mun; }
  // Quando a cidade manda guardar as armas, fica-se de mãos vazias; na Casa Savana continua a poder-se treinar
  get fechadas() { return !this.g.mundo.armas && !this.loja?.naCarreira && !this.g.n.dentro?.def.armas; }
  tem(id) { return MUNICAO[id] ? this.mun[id] > 0 : id === 'maos' || (!!this.inv[id] && !this.fechadas); }
  // Acessórios: nos quatro bits de baixo os que se têm, nos de cima os que estão postos
  xDe(id) { return this.ax[id] >> 4 & 15; }
  efe(id) { return comX(id, this.xDe(id)); }
  // Compra, põe ou tira um acessório. O ponto e a luneta trocam-se um pelo outro
  acessorio(id, k) { const c = ACESSORIOS[k]; if (!c || !(ACEITA[id] & c.bit)) return false; const w = this.ax[id] | 0, t = w & 15 | c.bit, posto = w >> 4 & c.bit; let p = w >> 4 & 15; p = posto ? p & ~c.bit : (p | c.bit) & ~(c.fora || 0); this.ax[id] = t | p << 4; const m = this.efe(id).pente; if (this.mag[id] > m) { this.mun[ARMA[id].mun] = Math.min(MAX[ARMA[id].mun], this.mun[ARMA[id].mun] + this.mag[id] - m); this.mag[id] = m; } if (this.id === id) { this.id = ''; this.escolhe(id, 1); } return !posto; }
  conta(id) { const a = ARMA[id]; return MUNICAO[id] ? this.mun[id] : !a ? 0 : a.mun ? (this.inv[id] ? (this.mag[id] || 0) + this.mun[a.mun] : 0) : this.inv[id] | 0; }
  // qtd: tiros que vêm com a arma, ou quantas coisas de atirar, ou munição. Devolve quanto entrou
  da(id, qtd) {
    if (ARMA[id]?.fab && !this.ax[id]) this.ax[id] = ARMA[id].fab * 17; const a = this.efe(id), n = this.g.n; if (MUNICAO[id]) { const q = Math.min(qtd ?? MUNICAO[id].lote, MAX[id] - this.mun[id]); if (q <= 0) return 0; this.mun[id] += q; this.pinta(); return q; } if (!a || id === 'maos') return 0;
    if (a.tipo === 'atira') { const q = Math.min(qtd ?? 1, a.max - (this.inv[id] | 0)); if (q <= 0) return 0; this.inv[id] = (this.inv[id] | 0) + q; this.pinta(); n.ensina('armaRoda'); return q; }
    const nova = !this.inv[id]; this.inv[id] = 1; let q = nova ? 1 : 0; if (a.mun) { let b = qtd ?? a.pente * 2; if (nova) { const m = Math.min(a.pente, b); this.mag[id] = m; b -= m; } const e = Math.min(b, MAX[a.mun] - this.mun[a.mun]); this.mun[a.mun] += e; q += e; } n.ensina('armaRoda'); this.pinta(); return q;
  }
  tira(id, qtd) { if (MUNICAO[id]) { this.mun[id] = Math.max(0, this.mun[id] - (qtd ?? 1e9)); this.pinta(); return; } if (id === 'maos' || !this.inv[id]) return; if (ARMA[id].tipo === 'atira' && qtd && this.inv[id] > qtd) this.inv[id] -= qtd; else { delete this.inv[id]; delete this.mag[id]; if (this.id === id) this.escolhe('maos', 1); if (this.ult === id) this.ult = 'maos'; } this.pinta(); }
  // A esquadra fica com tudo o que é arma. A chave de rodas é ferramenta e volta com o resto das coisas
  confisca() { let k = 0; for (const a of LISTA) if (this.inv[a.id] && a.id !== 'maos' && a.id !== 'chave' && a.id !== 'pedra') { k++; delete this.inv[a.id]; delete this.mag[a.id]; } for (const t of TIPOS) this.mun[t] = 0; this.poeColete(0); this.ult = 'maos'; this.escolhe('maos', 1); return k; }
  escolhe(id, mudo) {
    const g = this.g, a = this.efe(id); if (!a || !this.tem(id)) return false; if (id === this.id && a === this.a && this.M.id === (a.tipo === 'mao' ? null : id)) return true; this.para(); if (id === 'maos' && this.id !== 'maos') this.ult = this.id; this.id = id; this.a = a; this.M.poe(id, a.x | 0); this.zo = 0; if (a.tipo === 'mao') this.M.tira(); g.player.arma = a.tipo === 'mao' ? null : a; this.miraT = false; this.bloom = 0; this.querT = -9; this.proxT = g.time + 0.32; this.trocaT = g.time;
    if (!mudo) { const P = g.player.pos; if (a.mun) g.audio.tiro('recarga', P.x, P.y + 1.2, P.z); else g.audio.golpe?.('vento', 0.3, P.x, P.y + 1.2, P.z); if (a.mun) g.n.ensina('armaFogo'); else if (a.tipo === 'atira') g.n.ensina('armaAtira'); } this.pinta(true); return true;
  }
  // A seguinte que se tem, para a roda do rato: ds 1 ou -1
  passa(ds) { const L = LISTA.filter(a => this.tem(a.id)), i = L.findIndex(a => a.id === this.id); this.escolhe(L[(i + ds + L.length) % L.length].id); }
  grupo(k) { const L = LISTA.filter(a => a.grupo === k && this.tem(a.id)); if (!L.length) return false; const i = L.findIndex(a => a.id === this.id); return this.escolhe(L[(i + 1) % L.length].id); }

  // ---------- Antes de o jogador se mexer ----------
  antes(dt) {
    const g = this.g, n = g.n, pl = g.player, I = g.input, M = this.M, t = g.time, v = pl.car; this.roda.antes(dt); if (!this.tem(this.id) || (n.dentro && this.id !== 'maos' && !this.loja.naCarreira && !n.dentro.def.armas && (this.a.mun || this.a.assusta))) this.escolhe('maos', 1); const a = this.a, frases = $('#frases')?.hidden === false, fogo = !!a.mun, atira = a.tipo === 'atira', rag = pl.st === 'rag';
    // Muda-se de mãos vazias para isto quando há mais que fazer com elas
    const some = !pl.forcaMira && !!(v || g.cable || pl.agarrado || pl.preso || pl.guia || (pl.man && !pl.man.passo) || pl.danca || pl.colo || n.falando || g.cut || pl.swim); M.oculta = some; if (rag && M.m) M.descai(); this.visivel = !!M.m && !some && !M.vazia && !rag; pl.arma = a.tipo === 'mao' ? null : a; if (this.visivel && fogo) this.vistoT = t; pl.peso = (this.visivel ? a.pesa || 1 : 1) * (this.col.v > 0 ? COLETES[this.col.n].pesa : 1) * (pl.colo?.lento || 1) * (pl.carga || 1);
    const pronto = !some && !rag && n.livre({ sala: this.loja.naCarreira }) && !(pl.rolaT > 0) && !this.roda.on, naJ = !!v && fogo && JANELA(a) && !v.boat && !v.assento && !pl.alheio && !!v.S.roof && n.livre({ carro: true }) && !this.roda.on; this.pronto = pronto; this.naJ = naJ;
    if (n.livre({ carro: true }) && !this.roda.on && !frases) { if (!v) { for (let i = 1; i < 9; i++) if (I.hit['Digit' + i]) { I.hit['Digit' + i] = 0; if (!this.grupo(i - 1)) g.audio.ui?.(2); } if (I.wheel) { /* pelo óculo, a roda do rato aproxima e afasta */ if (pl.oculo) this.zo = I.wheel < 0 ? 1 : 0; else this.passa(Math.sign(I.wheel)); I.wheel = 0; } if (I.hit.KeyR && fogo) { I.hit.KeyR = 0; this.recarrega(true); } } }
    // No telemóvel a mira é um botão de ligar e desligar: sobra um dedo para o manípulo e outro para disparar
    if (I.touch.on && ((fogo || atira) && pronto || pl.colo?.leva)) { if (I.hit.M2) this.miraT = !this.miraT; I.aim = this.miraT; } else this.miraT = false;
    const mira = this.mira = pronto && (fogo || atira) && I.aim; pl.oculo = mira && a.oculo && !this.R && M.k > 0.86 ? a.oculo * (this.zo ? 0.5 : 1) : 0; pl.zoomA = mira && fogo ? (a.longa ? 43 : 48) - (a.ponto ? 4 : 0) : 0; pl.apronta = false; M.mira = false; M.temAlvo = false; this.naMira = null;
    if ((pronto || naJ) && fogo) {
      if (I.hit.M0) this.querT = t + 0.22; if (a.auto && I.fogo) this.querT = t + 0.05; if (this.querT > t && !v) { const s = n.m.combate?.respeito(pl.pos); if (s) { this.querT = -9; if (t > (this.respT || 0)) { this.respT = t + 4; g.hud.toast(s.motivo || 'Aqui guarda-se respeito.'); } } } if (this.querT > t) this.prontoT = t + 0.95; this.olha(v); if (!v) { M.mira = mira || t < this.prontoT; pl.apronta = M.mira && !mira; M.alvo.copy(this.alvoP); M.temAlvo = true; this.miT = mira ? (this.miT || 0) + dt : 0; if (mira) { this.ajuda(dt); this.livreDeTiro(dt); } else this.tapada = false; }
    } else this.querT = -9;
    /* uma cena manda apontar: js/bancos/assalto.js */ if (pl.forcaMira && fogo && this.visivel) { M.mira = M.temAlvo = true; M.alvo.copy(pl.forcaMira); }
    if (atira) this.T.antes(dt, pronto, mira, I); this.Ab.antes(dt);
  }
  // O que está no centro do ecrã, a contar do corpo para a frente (o que ficou atrás do ombro não conta)
  olha(v) {
    const g = this.g, c = g.camera, pl = g.player, P = v ? v.pos : pl.pos; c.getWorldDirection(D); O.copy(c.position); const s = Math.max(0.3, (P.x - O.x) * D.x + (P.y + 1.4 - O.y) * D.y + (P.z - O.z) * D.z + (v ? v.S.L * 0.5 : 0.35)); O.addScaledVector(D, s); const r = this.B.raio(O, D, this.a.alcance ? this.a.alcance * 1.7 : 60, pl, v?.body); this.alvoP.copy(O).addScaledVector(D, Math.max(r.t, v ? 3 : 1.2)); r.dist = this.alvoP.distanceTo(P); this.naMira = r; return r;
  }
  // O cano sai do ombro e a vista de trás dele: às vezes vê-se o alvo e o tiro bate na esquina. Nesse caso a mira avisa
  livreDeTiro(dt) { if ((this.tapT = (this.tapT || 0) - dt) > 0) return; this.tapT = 0.1; const pl = this.g.player, de = t1.set(pl.pos.x - Math.cos(pl.yaw) * 0.16, pl.pos.y + this.Ab.alto, pl.pos.z + Math.sin(pl.yaw) * 0.16).clone(), d = t2.subVectors(this.alvoP, de).clone(), l = d.length(); if (l < 1.6) { this.tapada = false; return; } d.divideScalar(l); const r = this.B.raio(de, d, l, pl); this.tapada = r.t < l - 0.7 && !r.e && !r.alvo && !r.amigo; }
  // Com o dedo ou com o comando a mira pousa devagar em quem está a ameaçar. Com o rato, nunca
  ajuda(dt) {
    const g = this.g, I = g.input, pl = g.player, C = pl.cam; if (!(I.touch.on || performance.now() - (I.gpT || -1e9) < 5000)) return; const o = g.camera.position, y0 = Math.atan2(D.x, D.z), p0 = Math.asin(clamp(D.y, -1, 1)), lim = this.a.alcance, ja = this.miT < 0.3; /* no instante em que se aponta, salta para a pessoa mais perto do centro; depois disso só acompanha quem ameaça */ let b = null, m = ja ? 0.24 : 0.13;
    const ve = (x, y, z) => { const dx = x - o.x, dy = y - o.y, dz = z - o.z, h = Math.hypot(dx, dz); if (h > lim || h < 1.5) return; const a = wrapAngle(Math.atan2(dx, dz) - y0), q = Math.atan2(dy, h) - p0, e = Math.hypot(a, q); if (e < m) { m = e; b = [a, q]; } };
    for (const e of g.peds.list) if (e.st !== 'rag' && !e.gone && !e.lu?.ko && ((e.lu?.hostil && e.lu.alvo === pl) || (e.officer && e.fogo) || ja && !e.crianca && !e.intocavel && !e.friend && !e.surge)) ve(e.pos.x, e.pos.y + 1.2, e.pos.z); for (const A of this.B.alvos) if (A.centro) ve(A.centro.x, A.centro.y, A.centro.z); if (b) { const k = 1 - Math.exp(-(ja ? 13 : 5) * dt); C.yaw += b[0] * k; C.pitch -= b[1] * k; }
  }

  // ---------- Depois de o jogador se mexer ----------
  update(dt) {
    const g = this.g, pl = g.player, C = pl.cam, t = g.time, a = this.a, v = pl.car; this.B.update(dt); this.H.update(dt); this.T.update(dt); this.loja.update?.(dt); this.caixas.update(dt); this.bloom = damp(this.bloom, 0, t - this.ultTiro < 0.14 ? 1.2 : 5.5, dt); this.recuo(dt, C, t);
    this.recargas(dt); if (this.querT > t && t >= this.proxT && (this.naJ || (this.pronto && this.M.k > 0.6))) { if (!this.R) this.dispara(); else if (a.umAUm && this.mag[a.id] > 0) { this.para(); this.dispara(); } } const jan = this.naJ && (t < this.prontoT || g.input.aim); if (jan) { const s = D.x * v.fwd.z - D.z * v.fwd.x >= 0 ? 1 : -1; pl.miraCarro = { s, dir: (this.dJ ||= V()).copy(D), longa: a.longa }; this.H.naJanela(v, a, D); } else { pl.miraCarro = null; this.H.naJanela(null); } this.vista(dt); this.veChao(dt); this.redes(dt); this.ecraT(dt); this.corpoColete(dt);
  }
  dispara() {
    const g = this.g, n = g.n, pl = g.player, a = this.a, M = this.M, C = pl.cam, t = g.time, v = pl.car; if (!(this.mag[a.id] > 0)) { this.querT = -9; this.proxT = t + 0.35; g.audio.tiro('vazio', pl.pos.x, pl.pos.y + 1.4, pl.pos.z); this.recarrega(); return; } if (!a.auto) this.querT = -9;
    this.mag[a.id]--; this.proxT = Math.max(this.proxT, t - 0.034) + a.cad; this.ultTiro = t; this.prontoT = t + 0.95; const mexe = v ? 0.7 + v.speed / 14 : Math.min(2.2, pl.speed / 3.3), cone = (a.abre + a.mexe * mexe + this.bloom) * (this.mira ? 1 : v ? 1.7 : a.bagos ? 1.2 : 2.3) * (!v && !pl.grounded ? 2 : 1); let de, boca;
    if (v) { this.H.janela(v, a, D, this.boca); boca = this.boca.clone(); de = boca.clone(); n.ensina('armaCarro'); } else { de = V(pl.pos.x - Math.cos(pl.yaw) * 0.16, pl.pos.y + this.Ab.alto, pl.pos.z + Math.sin(pl.yaw) * 0.16); boca = (M.ponta(this.boca) || de).clone(); M.dispara(); }
    const r = this.B.tiro({ de, para: this.alvoP.clone(), quem: pl, a, cone, boca }), k = this.mira ? 1 : 1.35; this.coiceDe(a, k, C, t); this.bloom = Math.min(0.06, this.bloom + a.abre * 0.6 + (a.auto ? 0.0045 : 0.007)); g.input.treme?.(0.15 + a.forca * 0.35);
    if (a.id !== 'cunene' && a.id !== 'lucala') { const yw = v ? Math.atan2(D.x, D.z) : pl.yaw, q = boca.clone().addScaledVector(D, a.longa ? -0.42 : -0.13); const y0 = v ? g.city.ground(q.x, q.z) : pl.grounded ? pl.pos.y : g.city.ground(q.x, q.z), sai = () => this.B.X.capsula(q, yw, a, y0, v?.vel); if (a.bomba) n.daqui(0.34, sai); else sai(); }
    (g.stats.tiro ||= { n: 0, ok: 0 }).n++; if (r.gente.size) g.stats.tiro.ok++; this.barulho(pl.pos, r.gente.size, a.abafa ? 0.3 : 1); this.falaTiro(r.P); this.pinta(); if (!this.mag[a.id] && this.mun[a.mun] > 0) n.daqui(0.3, () => { if (this.a === a && !this.R && !this.mag[a.id]) this.recarrega(); });
  }
  // O coice. A subida da mira faz-se em poucos fotogramas e volta quase toda quando se pára de disparar; quem já a puxou para baixo com o rato não a vê descer duas vezes.
  // Para os lados não é à sorte: cada arma tem o seu jeito de fugir, e aprende-se. O solavanco (C.tranco) é só da imagem: uma mola que volta sempre ao sítio
  coiceDe(a, k, C, t) {
    const n = this.seg = t - (this.ultC ?? -9) < 0.32 + a.cad ? (this.seg | 0) + 1 : 1; this.ultC = t; const up = a.recuo[0] * k * (n > 9 ? 0.55 : n > 5 ? 0.8 : 1), la = a.recuo[1] * k * (Math.sin(n * 0.62 + a.grupo) * 1.15 + (Math.random() - 0.5) * 0.7), S = this.sobe ||= { p: 0, y: 0 }; S.p += up; S.y += la; this.coice += up * 0.75; const K = C.tranco ||= { p: 0, r: 0, z: 0, vp: 0, vr: 0, vz: 0 }, f = (a.forca || 1) * (a.auto ? 0.62 : 1); K.vp += 0.34 * f; K.vr += (n % 2 ? 0.3 : -0.3) * f * (0.7 + Math.random() * 0.6); K.vz += 1.05 * f;
  }
  recuo(dt, C, t) {
    const S = this.sobe; if (S && (S.p > 1e-5 || Math.abs(S.y) > 1e-5)) { const k = 1 - Math.exp(-40 * dt), p = S.p * k, y = S.y * k; S.p -= p; S.y -= y; C.pitch -= p; C.yaw -= y; }
    if (this.coice > 1e-4) { const dele = C.pitch - (this.pitU ?? C.pitch); if (dele > 0) this.coice = Math.max(0, this.coice - dele); if (t - this.ultTiro > 0.12) { const k = this.coice * (1 - Math.exp(-7 * dt)); this.coice -= k; C.pitch += k; } } this.pitU = C.pitch;
    const K = C.tranco; if (K?.vivo || K && (K.vp || K.vz)) { for (let r = Math.min(dt, 0.1); r > 0; r -= 0.01) { const h = Math.min(r, 0.01); K.vp += (-520 * K.p - 25 * K.vp) * h; K.p += K.vp * h; K.vr += (-420 * K.r - 21 * K.vr) * h; K.r += K.vr * h; K.vz += (-380 * K.z - 24 * K.vz) * h; K.z += K.vz * h; } K.vivo = Math.abs(K.p) + Math.abs(K.r) + Math.abs(K.z) + Math.abs(K.vp) * 0.05 + Math.abs(K.vz) * 0.05 > 2e-4; if (!K.vivo) K.p = K.r = K.z = K.vp = K.vr = K.vz = 0; }
  }
  // ---------- Recarregar ----------
  recarrega(pedido) {
    const g = this.g, a = this.a, P = g.player.pos; if (!a.mun || this.R) return false; const m = this.mag[a.id] || 0; if (m >= a.pente) return false; if (!(this.mun[a.mun] > 0)) { if (pedido || !m) this.semBalas(a); return false; }
    this.R = { a, t: 0, seg: a.rec, soou: false }; this.M.recarrega(a.rec); this.miraT = false; if (!a.umAUm) g.audio.tiro('recarga', P.x, P.y + 1.3, P.z); return true;
  }
  semBalas(a) { const t = this.g.time; if (t < (this.semT || 0)) return; this.semT = t + 3; this.g.hud.toast(`Acabou a munição · ${a.nome}`, 'alerta'); }
  para() { if (!this.R) return; this.R = null; this.M.para(); }
  recargas(dt) {
    const g = this.g, R = this.R, pl = g.player; if (!R) return; const a = R.a, P = pl.pos; if (this.a !== a || pl.st === 'rag' || pl.swim || g.dying) { this.para(); return; } R.t += dt; if (!R.largou && R.t > a.rec * 0.24 && !a.umAUm) { R.largou = true; /* só cai ao chão o carregador que ficou vazio; com balas dentro, guarda-se */ if (!(this.mag[a.id] > 0) && this.M.m?.pente && !this.M.I?.roda && !pl.car) this.B.X.carregador(this.M.m.pente, pl.pos.y); /* tambor e canos que se abrem: as cápsulas gastas caem aos pés */ if ((this.M.I?.roda || this.M.I?.quebra) && !pl.car) { const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw); for (let i = Math.min(6, a.pente - (this.mag[a.id] || 0)); i > 0; i--) this.B.X.capsula(t1.set(P.x + s * 0.34 - c * 0.12, P.y + 1.12, P.z + c * 0.34 + s * 0.12), pl.yaw, a, P.y, null, 0.25); } } if (a.umAUm && !R.soou && R.t > a.rec * 0.76) { R.soou = true; g.audio.tiro('vazio', P.x, P.y + 1.3, P.z); } if (R.t < R.seg) return;
    const q = a.umAUm ? 1 : Math.min(a.pente - (this.mag[a.id] || 0), this.mun[a.mun]); this.mag[a.id] = (this.mag[a.id] || 0) + q; this.mun[a.mun] -= q; this.R = null; this.pinta(); if (a.umAUm && this.mag[a.id] < a.pente && this.mun[a.mun] > 0 && !(this.querT > g.time)) { this.R = { a, t: 0, seg: a.rec, soou: false }; this.M.recarrega(a.rec); } else { this.proxT = Math.max(this.proxT, g.time + 0.08); if (a.bomba) this.M.bo = 0.05; }
  }

  // ---------- Colete ----------
  // Tronco e pernas: parte do dano fica nas placas. Devolve o que passa
  absorve(dano, tipo, zona) { const c = this.col, cab = zona === 'cabeca' ? COLETES[c.n]?.gola || 0 : 1; if (!(c.v > 0) || !cab || !(dano > 0)) return dano; const k = Math.min(c.v, dano * cab * (/bala|chumbo|explosao|lamina/.test(tipo || '') ? 0.86 : 0.55)); c.v -= k; if (c.v < 0.5) { c.v = 0; this.g.hud.toast('O colete já não aguenta mais', 'alerta'); this.vesteColete(); } this.pinta(); return dano - k; }
  poeColete(n, v) { this.col = { n, v: n ? v ?? COLETES[n].aguenta : 0 }; this.vesteColete(); this.pinta(); if (n) this.g.n.ensina('armaColete'); }
  // O colete leve anda por baixo da roupa; os outros vêem-se
  vesteColete() { const b = this.g.player.b, n = this.col.v > 0 && this.col.n > 1 ? this.col.n : 0; if (this.cm && (this.cm.userData.n !== n || this.cm.parent !== b?.bones?.[2])) { this.cm.removeFromParent(); this.cm = null; } if (!n || this.cm || !b?.bones) return; const m = this.cm = new THREE.Mesh(colete(n), this.g.M.prop); m.userData.n = n; m.castShadow = m.receiveShadow = true; const L = b.md?.colete || [1, 1, 1]; m.scale.set(...L); b.bones[2].add(m); }
  corpoColete(dt) { if ((this.ctT = (this.ctT || 0) - dt) > 0) return; this.ctT = 0.5; this.vesteColete(); }

  // ---------- Quem ouve e quem vê ----------
  // Tiros na rua: se houver um agente por perto, estrelas já; se houver gente, alguém telefona. No mato e na carreira de tiro, nada
  barulho(P, acertou, k = 1, grau = 0.55, porque = 'Alguém ouviu os tiros') {
    const g = this.g, n = g.n, t = g.time; if (g.police.on === false || this.loja.naCarreira || t < this.crT) return; this.crT = t + 5; const x = P.x, z = P.z; if (acertou) return; /* quem acertou em alguém já é tratado pela luta */ let ag = false, gente = 0; for (const e of g.peds.list) { if (e.gone || e.sala || e.lu?.ko || e.lu?.hostil) continue; const d = e.pos.distanceTo(P); if (e.officer ? d < 70 * k : false) ag = true; else if (d < 48 * k) gente++; } if (!ag) for (const u of g.vehicles) if (u.S.police && u.ai && u.driver === u.ai && u.pos.distanceTo(P) < 85 * k) ag = true;
    const d = { x, z, grau, serio: true, autor: g.player, porque }; if (ag || g.police.level > 0) n.avisa('crime', 'tiros', d); else if (gente) { if (this.queixa) return; this.queixa = true; n.daqui(rnd(2.6, 5), () => { this.queixa = false; if (g.state === 'play' && !g.dying) n.avisa('crime', 'tiros', d); }); }
  }
  // 0: nada; 1: arma na mão; 2: disparou há pouco
  perigo() { const t = this.g.time; return t - this.ultTiro < 9 ? 2 : t - this.vistoT < 1.6 ? 1 : 0; }
  vista(dt) {
    const g = this.g, n = g.n, t = g.time, pl = g.player; if ((this.vT = (this.vT || 0) - dt) > 0) return; this.vT = 0.2; const a = this.a, assusta = this.visivel && (!!a.mun || !!a.assusta) && !this.loja.naCarreira && !n.dentro;
    // Uma pessoa na mira pára e levanta as mãos; quem está à volta afasta-se
    const e = this.mira && a.mun && assusta ? this.naMira?.e : null; if (e && e === this.alvoE && this.naMira.dist < 16) { if (++this.alvoN > 1) this.rende(e); } else { this.alvoE = e; this.alvoN = 0; } for (const q of this.rendidos ||= []) if (!q.e.gone && t - q.t > 2.6) { if (q.e.poseExtra === q.p) q.e.poseExtra = null; q.e.face = false; q.fim = true; const C = n.m.combate; if (q.e.st === 'idle' && !q.e.lu?.hostil && C) { C.toma(q.e); q.e.lu.alvo = pl; C.foge(q.e, 0.05); } } else if (q.e.gone || q.e.st === 'rag' || q.e.lu?.hostil) { if (!q.e.gone && q.e.poseExtra === q.p) q.e.poseExtra = null; q.fim = true; } this.rendidos = this.rendidos.filter(q => !q.fim);
    // Agente que vê a arma: primeiro manda guardá-la, e só depois é crime
    if (!assusta || g.police.level > 0 || g.police.on === false || g.cut) { this.avG = null; return; } let q = null, m = 17; for (const o of g.peds.list) if (o.officer && !o.gone && o.st !== 'rag') { const d = o.pos.distanceTo(pl.pos); if (d < m && !this.T.tapa(o.pos, pl.pos)) { m = d; q = o; } } if (!q) { this.avG = null; return; }
    if (!this.avG) { this.avG = { t, e: q }; g.vida?.fala?.diz?.(q, pick(FALA.guarda), 2.6); q.gesto?.(24, 2.4); n.ensina('armaVista'); } else if (t - this.avG.t > 4.2) { this.avG = null; n.avisa('crime', 'arma', { x: pl.pos.x, z: pl.pos.z, grau: 0.6, serio: true, autor: pl, porque: 'Não guardaste a arma' }); }
  }
  rende(e) {
    const g = this.g, n = g.n, R = this.rendidos ||= [], t = g.time, q = R.find(o => o.e === e); if (q) { q.t = t; return; } const C = n.m.combate; if (!C?.podeFerir(e) || e.officer || e.ia || e.keep || e.sala || e.friend || e.lu?.hostil || !(e.st === 'walk' || e.st === 'idle')) return; if (e.roda) g.peds.sai(e); e.lider = null; e.cruz = null; e.larga?.(); e.st = 'idle'; e.t = 0; e.wt = 6; e.face = true; const p = e.poseExtra = { maosAoAr: 1 }; R.push({ e, p, t }); g.vida?.fala?.diz?.(e, pick(FALA.medo), 2.2); g.peds.scare(e.pos, 9); e.st = 'idle'; e.poseExtra = p; e.t = 0; e.wt = 6;
    if (t > (this.amT || 0)) { this.amT = t + 25; const w = C.testemunha(e.pos, e), P = e.pos; if (w) n.daqui(w === 'policia' ? 0.5 : rnd(5, 8), () => { if (g.state === 'play' && !g.dying) n.avisa('crime', 'arma', { x: P.x, z: P.z, grau: 0.55, serio: true, autor: g.player, porque: 'Apontaste uma arma a alguém' }); }); }
  }
  // Para os agentes (js/agentes.js) e para quem se bate connosco (js/mod/combate.js)
  agente(e, dt, lv) { return this.H.agente(e, dt, lv); }
  adversario(e, dt, lu, car, D, ux, uz) { return this.H.adversario(e, dt, lu, car, D, ux, uz); }

  // ---------- Coisas no chão ----------
  cai(id, P, qtd = 0) { const g = this.g, m = monta(g, id); if (!m) return null; const x = P.x + rnd(-0.5, 0.5), z = P.z + rnd(-0.5, 0.5), y = (g.phys.cast(x, P.y + 1, z, 0, -1, 0, 4)?.timeOfImpact ?? 1) * -1 + P.y + 1; m.rotation.set(0, rnd(0, 6), Math.PI / 2, 'YXZ'); m.position.set(x, y + 0.035, z); g.scene.add(m); const c = { id, qtd, m, x, y, z, t: g.time, k: 'ch' + (this.nch = (this.nch || 0) + 1) }; this.chao.push(c); if (this.chao.length > 12) this.some(this.chao[0]); return c; }
  some(c) { c.m.removeFromParent(); const i = this.chao.indexOf(c); if (i >= 0) this.chao.splice(i, 1); }
  veChao(dt) {
    const g = this.g, n = g.n, P = g.player.pos, t = g.time; for (const c of [...this.chao]) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (t - c.t > 100 && d > 25) { this.some(c); continue; } if (d > 1.5 || Math.abs(c.y - P.y) > 1.4 || g.player.car) continue; const a = ARMA[c.id]; if (n.accao(c.k, `Apanhar · ${a.nome}`, { d: d * 0.5 })) { const nova = !this.inv[c.id], q = this.da(c.id, c.qtd); this.some(c); g.audio.tiro(a.mun ? 'recarga' : 'vazio', P.x, P.y + 1, P.z); g.hud.toast(a.mun ? (nova ? `${a.nome} · ${c.qtd} tiros` : `+${q} · ${MUNICAO[a.mun].nome}`) : a.nome, 'bom'); g.player.b.toca?.('aterra', { vel: 1.3 }); } }
  }

  // ---------- Amigos em rede: vê-se o que têm na mão e os tiros que dão, mas ninguém se magoa ----------
  redes(dt) { const g = this.g, n = g.n; if (!g.rede?.on || (this.rT = (this.rT || 0) - dt) > 0) return; this.rT = 0.25; const i = this.visivel ? LISTA.indexOf(ARMA[this.id]) : 0; n.poe('ar', i ? i * 64 + (this.M.mira ? 32 : 0) + clamp(Math.round((0.7 - g.player.cam.pitch) * 14), 0, 31) : null); }
  falaTiro(P) { const g = this.g; if (!g.rede?.on || g.time < this.sussT) return; this.sussT = g.time + 0.16; g.n.evento('ti', LISTA.indexOf(ARMA[this.id]), Math.round(P.x * 10) / 10, Math.round(P.y * 10) / 10, Math.round(P.z * 10) / 10); }
  doAmigo(a, k) { const w = LISTA[k >> 6], f = a.fogo ||= new NaMao(this.g); if (!w || k <= 0 || w.tipo === 'mao') { f.tira(); a.fogo = null; return; } f.poe(w.id); f.mira = !!(k & 32) && !!w.mun; a.fp = (k & 31) / 14 - 0.7; }
  // Chamado por js/rede.js em cada pose do amigo
  poseAmigo(a) { const f = a.fogo, s = Math.sin(a.yaw), c = Math.cos(a.yaw), p = a.fp || 0; f.oculta = !!a.v; f.temAlvo = true; f.alvo.set(a.pos.x + s * 20, a.pos.y + 1.5 + Math.tan(p) * 20, a.pos.z + c * 20); }
  tiroAmigo(a, i, x, y, z) { const w = LISTA[i], g = this.g, cam = g.camera.position; if (!w?.mun || !(Math.abs(x) + Math.abs(y) + Math.abs(z) < 9e3) || !a.b || a.pos.distanceTo(cam) > 300) return; const P = V(x, y, z), B = a.fogo?.ponta(V()) || V(a.pos.x, a.pos.y + 1.4, a.pos.z); a.fogo?.dispara(); this.B.soVista(B, P, w); }

  // ---------- O que se vê no ecrã ----------
  ecra() {
    this.g.n.estilo('armas', CSS); const H = $('#hud'), cx = (id, ...F) => { const e = el('div'); e.id = id; e.hidden = true; e.append(...F); H?.append(e); return e; }; this.eC = el('div', 'meter'); this.eC.id = 'co'; this.eC.hidden = true; const i = el('i'); i.append(this.eCb = el('b')); this.eC.append(el('span', '', 'Colete'), i); $('#hp')?.after?.(this.eC);
    this.eO = cx('oculo', el('i'), el('i'), this.eD = el('span')); this.eM = cx('mira', el('i'), el('i'), el('i'), el('b'), this.eX = el('u'), this.eG = el('s'), this.eQ = el('em')); this.eG.hidden = this.eQ.hidden = true; this.eA = cx('arma', this.eI = el('span', 'des'), this.eN = el('b'), this.eR = el('i'), this.eT = el('small'));
  }
  pinta(tudo) {
    const a = this.a, c = this.col, m = this.mag[a.id] || 0; if (tudo) { this.eI.textContent = ''; if (a.tipo !== 'mao') this.eI.append(icone(a.id)); this.eT.textContent = a.nome; } const n = a.mun ? m : a.tipo === 'atira' ? this.inv[a.id] | 0 : ''; this.eN.textContent = n; this.eR.textContent = a.mun ? this.mun[a.mun] : ''; this.eA.classList.toggle('pouca', !!a.mun && m > 0 && m <= a.pente * 0.25); this.eA.classList.toggle('vazia', !!a.mun && !m); this.eC.hidden = !(c.n && c.v > 0); this.eCb.style.width = c.n ? clamp(c.v / COLETES[c.n].aguenta, 0, 1) * 100 + '%' : 0;
    /* junto da mira, só quando já restam poucas */ const q = !a.mun || a.pente < 3 || m > Math.max(1, a.pente * 0.25) ? '' : String(m); if (this.eQ.textContent !== q) { this.eQ.textContent = q; this.eQ.className = q === '0' ? 'zero' : ''; } this.eQ.hidden = !q;
  }
  acertou(ko, cab) { this.eX.className = ''; void this.eX.offsetWidth; this.eX.className = 'toca' + (cab ? ' cab' : '') + (ko ? ' ko' : ''); this.g.audio.tone?.(ko ? 520 : cab ? 1750 : 1250, ko ? 380 : cab ? 1500 : 1100, 0.04, 0.05, 'triangle'); }
  ecraT() {
    const g = this.g, pl = g.player, a = this.a, v = pl.car, r = this.naMira, H = a.tipo === 'mao' || g.cut || (v ? !this.naJ : pl.swim); if (this.eA.hidden !== H) this.eA.hidden = H; const oc = !!pl.oculo; if (this.eO.hidden === oc) this.eO.hidden = !oc; if (oc) { const d = r?.dist | 0; if (d !== this.dO) { this.dO = d; this.eD.textContent = d + ' m'; } }
    const t = g.time, on = !oc && !g.menuOpen && ((this.pronto && a.mun && this.visivel) || this.naJ || (a.tipo === 'atira' && this.mira)); if (this.eM.hidden === on) this.eM.hidden = !on; const I = g.input; if (I.touch.on) { const R = I.root, k = (this.pronto && (a.mun || a.tipo === 'atira') || pl.colo?.leva ? 1 : 0) + (this.naJ ? 2 : 0) + (a.tipo === 'atira' || pl.colo?.leva ? 4 : 0) + (this.miraT ? 8 : 0) + (a.mun && (this.mag[a.id] || 0) < a.pente && this.mun[a.mun] > 0 ? 16 : 0) + (I.ml ? 32 : 0); if (R && k !== this.kT) { this.kT = k; R.classList.toggle('armado', !!(k & 3)); R.classList.toggle('mirando', !!(k & 8)); R.classList.toggle('podemira', !!(k & 1)); R.classList.toggle('carrega', (k & 17) === 17); const G = !(k & 1) && !!I.ml; veste(I.bBate, k & 1 ? k & 4 ? 'atira' : 'dispara' : 'bate', k & 1 ? k & 4 ? 'Atirar' : 'Disparar' : 'Bater'); veste(I.bGuarda, G ? 'guarda' : 'mira', G ? 'Guarda' : 'Apontar'); } } if (!on) return;
    const e = this.eM, cx = $('#cross'); if (cx && !cx.hidden) cx.hidden = true; const mexe = v ? 0.7 + v.speed / 14 : Math.min(2.2, pl.speed / 3.3), cone = a.mun ? (a.abre + a.mexe * mexe + this.bloom) * (this.mira ? 1 : v ? 1.7 : a.bagos ? 1.2 : 2.3) : 0.01, px = clamp(Math.tan(cone) / Math.tan(g.camera.fov * Math.PI / 360) * tela.h / 2, 3, 130); this.pxA = damp(this.pxA || px, px, 16, 0.016); const ps = Math.round(this.pxA); if (ps !== this.psA) { this.psA = ps; e.style.setProperty('--a', ps + 'px'); }
    const R = this.R, rk = R ? Math.round(clamp(R.t / R.seg, 0, 1) * 40) : -1; if (rk !== this.rkA) { this.rkA = rk; this.eG.hidden = rk < 0; if (rk >= 0) this.eG.style.setProperty('--r', rk / 40); }
    const o = g.opt, p = r?.e, cl = (o.mirac && o.mirac !== 'branca' ? o.mirac + ' ' : '') + (o.mira === 'ponto' ? 'so ' : o.mira === 'roda' && a.mun && !a.bagos ? 'roda ' : '') + (a.ponto && this.mira && this.M.k > 0.7 ? 'verm ' : '') + (this.mira && this.tapada && a.mun ? 'tapa ' : '') + (a.mun && r && r.dist > a.alcance * 1.15 ? 'longe ' : '') + (this.M.pv && this.M.kv > 0.6 ? 'cano ' : '') + (a.bagos ? 'chumbo ' : '') + (a.mun ? '' : 'solta ') + (p ? (p.friend || p.crianca || p.intocavel ? 'paz' : 'gente') : r?.amigo ? 'paz' : r?.alvo || (r?.dono?.wheels && !r.dono.remoto) ? 'gente' : ''); if (cl !== this.clM) { this.clM = cl; e.className = cl; }
  }
}
export { LISTA, ARMA, COLETES, BLINDAGEM, MUNICAO, ACESSORIOS, ACEITA, deFogo };
