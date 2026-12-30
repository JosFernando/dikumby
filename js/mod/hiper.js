// Hipermercados: um no Kilamba, outro na Nova Vida. Entra-se, leva-se um carrinho, enche-se e paga-se numa das caixas.
// O que se passa ao balcão e com o segurança é o das lojas (js/mod/lojas.js); a planta e o carrinho são daqui.
import * as THREE from 'three';
import { GB } from '../geo.js';
import { TEL } from '../versao.js';
import { HIPERS, PROMO } from '../hiper/lista.js';
import { COISA } from '../lojas/lista.js';
import * as SALA from '../hiper/sala.js';
import { ergueFora, casa } from '../hiper/fora.js';
import { folha, PEDACO } from '../hiper/arte.js';
import { limpa } from '../marcos.js';
import { encomendas } from '../casas/encomendas.js';
import { Carrinho, ATRAS } from '../hiper/carrinho.js';
import '../hiper/cenas.js';
import { serve, encaixe } from '../hiper/mala.js';
import { ALTO } from '../interior.js';
import { POSE } from '../gente/poses.js';
import { wrapAngle } from '../util.js';
const { hypot, PI, abs, atan2, random } = Math, pick = a => a[(random() * a.length) | 0];
const DIZ = { apita: ['Faz favor! Isso já passou na caixa?', 'Alto aí! Falta pagar.', 'Ei! A caixa é para trás.'] };

export function constroi(c) { c.hiper = {}; for (const H of HIPERS) { const q = casa(H); limpa(c, q.x0 + 54, q.Z, 1); ergueFora(c, H); c.hiper[H.id] = q; } }

export default class Hiper {
  constructor(g) {
    const n = g.n, C = g.city.hiper || {}; this.g = g; this.L = []; this.comC = new Set(); this.c = null; this.par = 0; this.letras(); if (!n.m.lojas) return; const planta = { tam: SALA.TAM, saida: SALA.SAIDA, vao: SALA.VAO, luz: [0.36, 0.36, 0.35], ergue: SALA.ergue, mexe: SALA.mexe, escolhe: SALA.escolhe, chega: s => this.chega(s) };
    for (const H of HIPERS) {
      const q = C[H.id]; if (!q) continue; const p = q.porta, aberta = () => n.m.lojas.aberta(H), l = { id: H.id, nome: H.nome, legenda: H.slogan, quem: H.caixas[0][0], look: 'segur1', v: H.semente, caixa: [18000, 42000], parede: '#eceee8', chao: H.chao, toldo: H.cor, abre: H.abre, musica: H.musica, corPorta: '#39444a', ha: 'Fresco à esquerda, frios ao fundo, casa e electro à direita. Leva um carrinho!', sala: planta, H, normal: id => Math.round(COISA[id].p * 0.85 / 10) * 10, dia: () => this.promo(), vende: (s, e) => this.vende(s, e), preco: id => (this.promo().id === id ? Math.round(COISA[id].p * 0.5 / 10) * 10 : l.normal(id)) };
      g.city.lojas[H.id] = { x: p.x, z: p.z, y: p.y, yaw: p.yaw, nx: -1, nz: 0 }; n.interior(n.m.lojas.def(l, { x: p.x, z: p.z, y: p.y, yaw: p.yaw, r: 2.1, semPolicia: true, quando: aberta, texto: () => `Entrar · ${H.nome}`, marca: { letra: 'Hi', cor: H.cor, nome: H.nome } }));
      n.lugar({ id: 'fechada:' + H.id, x: p.x, z: p.z, y: p.y, r: 2, quando: () => !aberta(), texto: `Fechado · abre às ${H.abre[0]}h`, faz: () => g.audio.golpe?.('corpo', 0.2, p.x, p.y + 1.3, p.z) });
      n.m.lojas.arromba(l, { x: p.x, y: p.y, z: p.z, nx: -1, nz: 0 }, 1.3, 2, aberta);
    }
    n.dica({ id: 'carrinho', grupo: 'Lojas', titulo: 'O carrinho', txt: 'Empurra-se a andar; para trás, puxa-se. <b>E</b> tira o que está ao lado do cesto. Paga-se na caixa.', toque: 'Empurra-se com o manípulo. <b>Tirar</b> mete no cesto o que está ao lado. Paga-se na caixa.' });
    n.dica({ id: 'mala', grupo: 'Lojas', titulo: 'Compras no carro', txt: 'Leva o carrinho até atrás do teu carro e carrega em <b>E</b> para arrumar os sacos.', toque: 'Leva o carrinho até atrás do teu carro e toca em <b>Arrumar os sacos</b>.' });
    n.ouve('entrou', (id, s) => this.entrou(id, s)); n.ouve('saiu', (id, s) => this.saiu(id, s)); for (const q of ['morto', 'detido']) n.ouve(q, () => this.c?.larga(true));
  }
  de(s) { const id = s?.def.loja?.id; return id && this.g.city.hiper?.[id] && HIPERS.find(H => H.id === id) || null; }
  // Uma coisa em promoção por dia. O dia é o da cidade, para calhar igual a quem joga junto
  promo() { const d = this.g.n.m.bens?.hoje ?? this.g.n.m.perfil?.dia ?? 0; return { d, id: PROMO[((d % PROMO.length) + PROMO.length) % PROMO.length] }; }
  chega(s) { SALA.chega(s); s.carro = null; for (const q of s.prod) q.tR = 0; }

  // ---------- Ao fundo, à direita: móveis e electrodomésticos para a casa de quem joga ----------
  vende(s, e) { const H = this.de(s); if (H) return encomendas(this.g.n, { quem: H.vende, e, corpo: { pos: e.pos, b: e._b }, f: [0.85, 0.7] }); }
  // Quem trabalha na loja repõe as prateleiras quando se está longe delas
  repoe(dt) {
    if ((this.tR = (this.tR || 0) - dt) > 0) return; this.tR = 0.5; const s = this.g.n.dentro, p = this.g.player; if (!this.de(s) || p.emb) return; const x = p.pos.x - s.O.x, z = p.pos.z - s.O.z; for (const q of s.prod) { const m = q.M.find(m => !m.visible); if (!m || hypot(q.pe[0] - x, q.pe[1] - z) < 7) { q.tR = 0; continue; } if ((q.tR += 0.5) > 18) { m.visible = true; q.tR = 12; } }
  }

  // ---------- Carrinhos ----------
  novo(H, x, y, z, yaw) { const c = new Carrinho(this.g, H, x, y, z, yaw); c.solto(); c.casa = [x, z]; this.L.push(c); return c; }
  entrou(id, s) {
    const H = this.de(s), c = this.c; if (/^casa/.test(id) && this.comC.size) this.arrumados(true); if (c?.meu) { if (H && c.H === H) { c.parque = null; c.sala = s; c.esvazia(); c.salta(); s.carro = c; } else { c.larga(true); this.tira(c); } } if (!H) return; const O = s.O; if (!c?.meu) this.novo(H, O.x - 12.3, ALTO, O.z + 7.5, PI).sala = s; this.g.n.daqui(2.2, () => { if (this.g.n.dentro === s && !s.carro && !s.itens.length) this.g.n.ensina('carrinho'); });
  }
  saiu(id, s) { const H = this.de(s); if (!H) return; const c = this.c; for (const q of [...this.L]) if (q.sala === s && !q.meu) this.tira(q); s.carro = null; if (c?.meu) { c.sala = null; c.parque = this.g.city.hiper[H.id]; c.salta(); if (c.sacos.length) this.g.n.daqui(1.6, () => { if (c.meu && c.sacos.length && !this.g.n.dentro) this.g.n.ensina('mala'); }); } }
  tira(c) { c.some(); this.L = this.L.filter(q => q !== c); if (this.c === c) this.c = null; }
  pega(c) {
    const s = this.g.n.dentro, L = this.g.n.m.lojas; if (!c.pega()) return; this.c = c; if (!s) { c.parque = this.g.city.hiper[c.H.id]; return; } c.parque = null; s.carro = c; /* o que já ia no saco de pano passa para o cesto */ for (const id of s.itens) if (!c.cheio) c.mete(id); L.saco.fecha(true); s.itens = c.itens.map(q => q.id); L.chip(s);
    c.aoLargar = () => { if (s.carro !== c) return; s.carro = null; s.itens = []; L.chip(s); };
  }
  // Um carro de quem joga mesmo ali: os sacos passam para lá. As compras já são de quem as pagou; isto é só arrumá-las
  mala(c) {
    const g = this.g, n = g.n; if (!c.sacos.length || c.volta || n.dentro || !n.livre()) return false; let b = null, m = 4.4; for (const v of g.vehicles) { if (!serve(v)) continue; const d = hypot(v.pos.x - c.x, v.pos.z - c.z) - v.S.L * 0.42; if (d < m) { m = d; b = v; } } if (!b) return false; const q = encaixe(c, b); if (!q) return false;
    if (n.accao('carrinho:mala', 'Arrumar os sacos', { d: 0.3 })) g.player.emb = c.arruma(b, q, () => { this.comC.add(b); b.tCompras = g.time + 420; }); return true;
  }
  // Sete minutos depois (ou chegando a casa) já alguém os levou para dentro
  arrumados(ja) { for (const v of this.comC) if (ja || v.dead || v.removed || this.g.time > v.tCompras) { for (const m of v.compras || []) m.removeFromParent(); v.compras = null; this.comC.delete(v); } }
  // O que está à mão: quem pára junto à barra de um carrinho pode levá-lo
  carrinhos(dt) {
    const g = this.g, n = g.n, p = g.player, P = p.pos, c = this.c; for (const q of this.L) { q.segue(); q.mexe(dt); }
    if (c?.meu && c.parque && !n.dentro && (P.x < c.parque.x0 - 3 || P.x > c.parque.x1 + 3 || P.z < c.parque.z0 - 3 || P.z > c.parque.z1 + 3)) { /* foi-se para longe de repente: o carrinho fica na loja */ c.larga(true); this.tira(c); } else if (c?.meu) { if (p.colo !== c.q || p.car || p.st !== 'foot' || (!p.emb && hypot(c.x - P.x, c.z - P.z) > 3.2)) c.larga(p.colo !== c.q && !!p.colo); else { if (!p.emb) this.mala(c); this.par = p.speed < 0.12 && !p.emb ? this.par + dt : 0; if (this.par > 0.8 && !c.volta && n.livre() && n.accao('carrinho:larga', 'Largar o carrinho', { tecla: 'G', d: 0.9 })) c.larga(); } }
    else if (this.L.length && n.livre() && !p.colo && !p.guia && p.grounded && !p.agarrado) {
      let b = null, m = 1.15; for (const q of this.L) { if (abs(q.y - P.y) > 1.3) continue; const x = q.x - Math.sin(q.yaw) * ATRAS, z = q.z - Math.cos(q.yaw) * ATRAS, d = hypot(x - P.x, z - P.z), a = abs(wrapAngle(atan2(q.x - P.x, q.z - P.z) - p.yaw)); if (d + a * 0.25 < m && a < 1.5) { m = d + a * 0.25; b = q; } } if (b && n.accao('carrinho:pega', b.itens.length || b.sacos.length ? 'Pegar no carrinho' : 'Levar um carrinho', { d: 0.35 })) this.pega(b);
    }
    // Lá fora há sempre um à espera debaixo da pala; os que ficam para trás são recolhidos quando ninguém vê
    if ((this.tc = (this.tc || 0) - dt) > 0) return; this.tc = 0.7; if (this.comC.size) this.arrumados(); for (const H of HIPERS) { const q = g.city.hiper?.[H.id]; if (!q) continue; const x = q.XF - 3.3, z = q.Z - 6.4, d = hypot(P.x - x, P.z - z), fora = this.L.filter(c => !c.sala && c.H === H); if (d > 170) { for (const c of fora) if (!c.meu) this.tira(c); continue; } if (!n.dentro && d < 150 && (d > 14 || !fora.length) && !fora.some(c => hypot(c.x - x, c.z - z) < 2)) this.novo(H, x, q.y, z, PI / 2); if (fora.length > 4) { const c = fora.find(c => !c.meu && hypot(c.x - P.x, c.z - P.z) > 45); if (c) this.tira(c); } }
    const s = n.dentro; if (this.de(s) && !this.L.some(c => c.sala === s && !c.meu && !c.itens.length && hypot(c.x - s.O.x + 12.3, c.z - s.O.z - 7.5) < 2) && hypot(P.x - s.O.x + 12.3, P.z - s.O.z - 7.5) > 6) this.novo(this.de(s), s.O.x - 12.3, ALTO, s.O.z + 7.5, PI).sala = s;
  }
  // Com coisas por pagar ao pé da saída: as antenas apitam e quem guarda a porta vira-se
  antenas(dt) {
    const g = this.g, n = g.n, s = n.dentro, H = this.de(s); if (!H || !s.luzAnt) return; const P = g.player.pos, x = P.x - s.O.x, z = P.z - s.O.z, falta = s.itens.length > 0 && !g.cut; if (falta && x < -8.7 && z > 9.2) s.apita = 1.1; if (!(s.apita > 0)) return; s.apita -= dt; if ((this.bT = (this.bT || 0) - dt) < 0) { this.bT = 0.34; g.audio.tone?.(1320, 1320, 0.16, 0.05, 'square'); }
    const e = s.seg; if (e && !e.gone && e.st === 'idle' && g.time > (this.gT || 0)) { this.gT = g.time + 7; g.vida.fala.diz(e, pick(DIZ.apita), 2.4, 1.95); }
  }
  // Letreiros e cartazes das duas casas numa só folha e numa só malha
  letras() {
    const g = this.g, C = g.city.hiper; if (!C) return; const cv = document.createElement('canvas'), kl = TEL ? 0.5 : 1; cv.width = cv.height = 1024 * kl; const x = cv.getContext('2d'); x.scale(kl, kl); folha(x, HIPERS); document.fonts?.load?.('400 60px "Lilita One"').then(() => { folha(x, HIPERS); if (this.mat?.map) this.mat.map.needsUpdate = true; }).catch(() => {});
    const M = this.mat = g.M.letreiro(cv); this.placas = HIPERS.map((H, i) => {
      const q = C[H.id], b = new GB(), P = (X, y, z, nx, nz, w, h, [a, d, l, k]) => { const u0 = a / 1024 + 0.001, u1 = (a + l) / 1024 - 0.001, v1 = 1 - d / 1024 - 0.001, v0 = 1 - (d + k) / 1024 + 0.001, tx = nz * w / 2, tz = -nx * w / 2; b.quad([X - tx, y - h / 2, z - tz], [X + tx, y - h / 2, z + tz], [X + tx, y + h / 2, z + tz], [X - tx, y + h / 2, z - tz], [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]); };
      P(q.XF - 0.66, 9.35, q.Z, -1, 0, 17, 2.15, PEDACO.nome(i)); P(q.XF - 0.66, 6.45, q.Z, -1, 0, 14, 0.86, PEDACO.slogan(i)); [-21.5, -16, 16, 21.5].forEach((u, k) => P(q.XF - 0.14, 2.85, q.Z + u, -1, 0, 4.3, 3.4, PEDACO.cartaz(i, k))); for (const s of [-1, 1]) P(q.x0 + 4.4, 7.1, q.Z - 9.6 + s * 0.32, 0, s, 4, 1.55, PEDACO.totem(i)); P((q.XF + q.x1 - 4) / 2, 7.2, q.Z + 25.34, 0, 1, 16, 2, PEDACO.nome(i)); P((q.XF + q.x1 - 4) / 2, 7.2, q.Z - 25.34, 0, -1, 16, 2, PEDACO.nome(i));
      const m = new THREE.Mesh(b.build(), M); m.position.y = q.y; m.name = 'letras ' + H.id; g.scene.add(m); return { m, q };
    });
  }
  update(dt) { if (this.g.n.m.lojas) { this.carrinhos(dt); this.antenas(dt); this.repoe(dt); } const P = this.g.camera.position; for (const { m, q } of this.placas || []) m.visible = hypot(P.x - q.XF, P.z - q.Z) < 620; }
}
