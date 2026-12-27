// Largo da Independência: na sexta-feira o debate das três listas, no domingo a contagem no ecrã grande e a festa de quem ganhou.

import { POSE } from '../gente/poses.js';
import { traje } from '../gente/multidao.js';
import { simbolo } from '../anuncios.js';
import { clamp } from '../util.js';
import { gesto } from '../gente/gestos.js';
import { LISTAS, IDS, PERGUNTAS, MESAS, CAMARA, COMISSAO, soma, inteiros, vence } from './partidos.js';
import { palco, Papelinhos } from './palco.js';
import { Tribuna } from './campanha.js';
import { retrato } from './boletim.js';
const { hypot, min, max, random, floor } = Math, SERIF = '"Lilita One","Arial Black",Impact,sans-serif', UI = '"Saira Condensed","Arial Narrow",Arial,sans-serif';
export const HD = [17, 20], HA = [18, 24], FECHO = 20;
// A que horas cada assembleia começa e acaba de mandar números (ordem de MESAS)
const TURNO = [[18.15, 18.75], [18.4, 19.15], [18.75, 19.35], [19.05, 19.7], [19.3, 19.9]];
const GENTE = ['p0', 'p2', 'p3', 'p5', 'p8', 'p9', 'p12', 'p13', 'mama1', 'mama3', 'mama5', 'zunga2', 'avo1', 'avo2', 'jov2', 'jov5', 'jov8', 'jov11', 'kotaj', 'igreja2', 'func5', 'jov3', 'jov12'];
const num = v => Math.round(v).toLocaleString('pt-PT'), hora = h => `${String(floor(h) % 24).padStart(2, '0')}:${String(floor(h % 1 * 60)).padStart(2, '0')}`;

// Os votos que já chegaram a esta hora: fracção de cada mesa
export function chegou(U, h) { return U.map((u, i) => { const [a, b] = TURNO[i], k = clamp((h - a) / (b - a), 0, 1); return { v: Object.fromEntries(IDS.map(id => [id, floor(u.v[id] * k)])), br: floor(u.br * k), nu: floor(u.nu * k), k }; }); }

export class Largo {
  constructor(C) {
    this.C = C; const g = this.g = C.g, n = g.n, c = g.city, p = n.sitio('independencia') || { x: 637, z: 0 }; this.x = p.x; this.z = p.z + 13.6; this.y = c.ground(p.x, p.z + 16); this.pub = { x: p.x, z: this.z + 12.5 }; this.pap = new Papelinhos(g); this.caras = {}; this.tr = null; this.tp = 0;
    n.marca('largo', { x: this.x, z: this.pub.z, letra: '✓', cor: '#e6b422', nome: 'Largo da Independência', longe: 700, quando: () => this.que() !== null && (C.segue || g.missions.done > 0 || C.nd > 1) }); n.lugar({ id: 'debate', x: this.x, z: this.z + 4.6, y: this.y, r: 6, texto: 'Fazer uma pergunta às três listas', quando: () => this.que() === 'debate' && !!this.tr && !this.perg, faz: () => this.pergunta() });
  }
  // O que está a acontecer no largo a esta hora
  que() { const { dia, hora: h } = this.C; return dia === 5 && h >= HD[0] && h < HD[1] ? 'debate' : dia === 0 && h >= HA[0] ? (h < FECHO ? 'contagem' : 'festa') : null; }
  update(dt) {
    this.pap.update(dt); const g = this.g, P = g.focus, q = this.que(), d = g.n.dentro ? 1e9 : hypot(P.x - this.x, P.z - this.pub.z); if (q !== this.q0 && this.tr) this.muda(q); if (q && d < (this.tr ? 230 : 205)) { if (!this.tr) this.abre(q); } else if (this.tr) this.fecha(); this.q0 = q; if (!this.tr) return; this.tr.arruma(); this.tr.update(dt);
    if ((this.tp -= dt) < 0) { this.tp = q === 'contagem' ? 0.5 : 1.2; this.pinta(q); } if (this.tr.fila.length || this.tr.quem) return; if ((this.pausa -= dt) < 0) { this.pausa = 7; this.guiao(q); }
  }
  abre(q) {
    const g = this.g, m = g.n.m; if (!this.P) { const L = IDS.map((id, i) => [(i - 1) * 1.75, LISTAS[id].cor, String(LISTAS[id].num)]); this.P = palco(g, this.x, this.y, this.z, 0, { w: 8.6, d: 3.8, h: 0.95, cor: '#1c2b3a', larg: 6.4, alt: 2.9, brilho: 0.85, fundo: (c, w, h) => { c.fillStyle = '#0c1a28'; c.fillRect(0, 0, w, h); }, cores: ['#36c5d8', '#fff1d0', '#e6b422'], pulpitos: L }); for (const id of IDS) { const cv = this.caras[id] = document.createElement('canvas'); cv.width = cv.height = 192; retrato(g.n, LISTAS[id].look, LISTAS[id].v, cv, 192); } } this.P.mostra(true);
    this.G = m.gente?.grupo?.({ id: 'largo', x: this.pub.x, z: this.pub.z, y: this.y, raio: 7.6, n: 44, pose: q === 'festa' ? 'festeja' : 'olha', forca: q === 'festa' ? 0.9 : 0.6, virado: { x: this.x, z: this.z }, looks: [...GENTE, ...IDS.flatMap(id => [traje('p4', LISTAS[id].camisa), traje('jov6', LISTAS[id].camisa)])] }); this.tr = new Tribuna(this.C, this.P, this.G, this.pub); this.tr.mudou = () => { this.tp = 0; }; const Z = this.P.pulp[0].z; IDS.forEach((id, i) => { const L = LISTAS[id]; this.tr.sobe(id, L.look, L.v, (i - 1) * 1.75, Z, 0, L.quem); }); this.tr.sobe('teresa', 'uni1', 2, -3.55, 0.9, 0.35, 'Teresa Caneta'); this.pausa = 1.2; if (this.pd !== this.C.nd) { this.pd = this.C.nd; this.perg = null; this.feitas = []; this.disse_ = {}; }
    m.musica?.coluna?.({ id: 'largo', x: this.x, y: this.y + 2, z: this.z, genero: 'semba', raio: 85, volume: 1, quando: () => !!this.tr && (this.que() === 'festa' ? !this.tr.quem : !this.tr.quem && !this.tr.fila.length) }); this.muda(q, true); this.tp = 0;
  }
  fecha() { this.tr?.desce(); if (this.tr?.disse) this.g.hud.leg.solta(); this.tr = null; this.G?.tira?.(); this.G = null; this.P?.mostra(false); this.pap.para(); this.g.n.m.musica?.apaga?.('largo'); }
  // Passagem de uma parte para outra com gente a ver
  muda(q, ja) {
    if (!q) { this.fecha(); return; } const g = this.g, C = this.C, w = q === 'festa' && C.ult?.v; if (this.G) this.G.pose = q === 'festa' ? 'festeja' : 'olha'; for (const id of IDS) { const e = this.tr?.e[id]; if (!e) continue; e.parado = q === 'debate' ? POSE.guarda : q === 'festa' ? (id === w ? POSE.acena : POSE.aplaude) : POSE.conversa; e.gesto(e.parado, 1e9); } if (this.tr?.e.teresa) this.tr.e.teresa.parado = POSE.guarda;
    if (w) { const L = LISTAS[w], K = g.n.m.musica?.col?.get('largo'); if (K) { K.genero = L.genero; K.lista = null; K.muda = 1; } this.pap.chove(this.pub.x, this.y, this.pub.z - 3, 9, ja ? 9 : 26, [L.cor, L.cor2, '#f7f1e3']); if (!ja) { this.tr.corta(...this.vitoria(w)); if (this.tr.d < 90) { g.n.m.gente?.mult?.clamor?.(this.tr.d, 1.5); g.audio.success?.(); g.player.b.toca?.(null); } } }
  }
  vitoria(w) { const L = LISTAS[w], t = this.C.ult, o = IDS.filter(i => i !== w).sort((a, b) => t[b] - t[a])[0]; return [['teresa', `Está fechado! Cinco assembleias, ${num(t.todos)} votos. Ganhou a lista ${L.num}, ${L.nome}!`, 'onda'], [o, `Os votos falaram. Parabéns, ${L.nome1}. Segunda cá estou, com perguntas.`, 'aplauso'], [w, 'Obrigado a quem votou. A Câmara é de todos.', 'aplauso'], [w, `Amanhã começamos por «${L.medidas[0][0]}». Podem cobrar!`, 'onda']]; }
  // O que se diz no palco quando não há mais nada na fila
  guiao(q) {
    const C = this.C, T = this.tr; if (q === 'debate') { const r = PERGUNTAS.filter(p => !this.feitas.includes(p.id)); if (!r.length) { T.junta(['teresa', 'E é tudo. Domingo falam vocês, com uma cruz.', 'aplauso'], ...IDS.map(id => [id, LISTAS[id].lema + (LISTAS[id].lema.endsWith('!') ? '' : '!'), 'aplauso'])); this.pausa = 24; return; } this.debate(r[floor(random() * r.length)], 'teresa'); }
    else if (q === 'contagem') { const U = C.U && chegou(C.U, C.hora), n = U ? U.filter(u => u.k >= 1).length : 0, i = U ? U.findIndex((u, k) => u.k > 0 && !this.disse_['m' + k]) : -1; if (i >= 0) { this.disse_['m' + i] = 1; T.junta(['teresa', `Estão a chegar os votos de ${MESAS[i][1]}!`, 'aplauso']); } else if (n && this.disse_.n !== n) { this.disse_.n = n; const s = soma(U), w = vence(s); T.junta(['teresa', `${n} de cinco assembleias. À frente, a lista ${LISTAS[w].num}, com ${num(s[w])} votos.`, 'aplauso']); } this.pausa = 3; }
    else if (q === 'festa') { const w = C.ult?.v; if (w && random() < 0.5) T.junta([w, ['Dancem, que amanhã há trabalho!', 'Quem trouxe a panela, que a abra!', 'Isto é de todos, também de quem votou noutro.'][floor(random() * 3)], 'onda']); if (w) this.pap.chove(this.pub.x, this.y, this.pub.z - 3, 9, 8, [LISTAS[w].cor, LISTAS[w].cor2, '#f7f1e3']); this.pausa = 20; }
  }
  debate(p, quem) { this.feitas.push(p.id); const T = this.tr, C = this.C, L = []; if (quem) L.push([quem, p.txt, 'nada']); for (const id of IDS) { const [t, r, k] = p.r[id]; L.push([id, t, r, () => C.mexe(id, k * 0.8)]); } if (quem) T.junta(...L); else T.corta(...L); }
  pergunta() {
    const g = this.g, r = PERGUNTAS.filter(p => !this.feitas.includes(p.id)), L = r.length ? r : PERGUNTAS; return g.n.menu({ titulo: 'Fazer uma pergunta', sub: 'A Teresa passa-te o microfone. As três listas respondem.', voltar: 'Só ouvir', itens: L.map(p => ({ nome: p.t, desc: `«${p.txt}»`, faz: () => { this.perg = p.id; gesto(g, 'acena', { seg: 2.4 }); g.vida?.fala?.diz?.({ pos: g.player.pos }, p.txt, 3, 2.1); this.debate(p); if (this.tr) this.tr.t = 3; } })) });
  }

  // ---------- O ecrã ----------
  pinta(q) {
    const C = this.C, T = this.tr, tela = this.P?.tela; if (!tela) return; tela.pinta((c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#12344e'); g.addColorStop(1, '#081420'); c.fillStyle = g; c.fillRect(0, 0, w, h); const t = (s, x, y, k, cor = '#fff', al = 'left', f = UI, mx = w) => { c.fillStyle = cor; c.textAlign = al; c.textBaseline = 'middle'; let z = k; do { c.font = `${f === SERIF ? 400 : 700} ${z}px ${f}`; z--; } while (c.measureText(s).width > mx && z > 8); c.fillText(s, x, y); };
      if (q === 'debate') { t('DEBATE', w * 0.04, h * 0.1, h * 0.13, '#e6b422', 'left', SERIF); t(CAMARA + ' · vota-se no domingo', w * 0.96, h * 0.1, h * 0.075, '#dfe9f2', 'right'); const s = inteiros(C.sond); IDS.forEach((id, i) => { const L = LISTAS[id], X = w * (0.035 + i * 0.32), W = w * 0.29, on = T?.quem === id; c.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,.14)'; c.fillRect(X - 4, h * 0.2 - 4, W + 8, h * 0.62 + 8); c.fillStyle = L.cor; c.fillRect(X, h * 0.2, W, h * 0.62); c.drawImage(this.caras[id], X + (W - h * 0.5) / 2, h * 0.2, h * 0.5, h * 0.5); c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(X, h * 0.68, W, h * 0.14); t(`${L.num} · ${L.quem}`, X + W / 2, h * 0.75, h * 0.085, '#fff', 'center', UI, W * 0.94); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(X, h * 0.87, W, h * 0.035); c.fillStyle = L.cor2 === '#14284b' ? '#f2a51f' : L.cor2; c.fillRect(X, h * 0.87, W * s[id] / 60, h * 0.035); t(s[id] + ' % na sondagem', X, h * 0.945, h * 0.06, '#dfe9f2'); }); return; }
      const U = C.U && chegou(C.U, q === 'festa' ? 24 : C.hora), s = U ? soma(U) : null, tot = C.U ? soma(C.U).todos : 0, v = s ? max(1, s.imbondeiro + s.luz + s.alianca) : 1, wn = q === 'festa' && C.ult?.v; if (wn) { const L = LISTAS[wn]; c.fillStyle = L.cor; c.fillRect(0, 0, w, h); simbolo(c, wn, w * 0.04, h * 0.14, h * 0.72); t('GANHOU', w * 0.42, h * 0.17, h * 0.13, L.cor2, 'left', SERIF); t(L.nome, w * 0.42, h * 0.37, h * 0.17, '#fff', 'left', SERIF, w * 0.54); t(`${num(s[wn])} votos · ${(s[wn] / v * 100).toFixed(1).replace('.', ',')} %`, w * 0.42, h * 0.55, h * 0.11, '#fff', 'left', UI, w * 0.54); t(IDS.filter(i => i !== wn).map(i => `${LISTAS[i].sigla} ${(s[i] / v * 100).toFixed(1).replace('.', ',')} %`).join('  ·  ') + `  ·  brancos ${num(s.br)}  ·  nulos ${num(s.nu)}`, w * 0.42, h * 0.7, h * 0.07, '#f3efe2', 'left', UI, w * 0.54); t(COMISSAO, w * 0.42, h * 0.86, h * 0.065, '#f3efe2', 'left', UI, w * 0.54); return; }
      t('CONTAGEM', w * 0.04, h * 0.1, h * 0.13, '#e6b422', 'left', SERIF); t(hora(C.hora), w * 0.96, h * 0.1, h * 0.12, '#fff', 'right', SERIF); IDS.forEach((id, i) => { const L = LISTAS[id], y = h * (0.21 + i * 0.185), p = s ? s[id] / v : 0; simbolo(c, id, w * 0.035, y, h * 0.155); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(w * 0.16, y + h * 0.075, w * 0.62, h * 0.075); c.fillStyle = L.cor; c.fillRect(w * 0.16, y + h * 0.075, w * 0.62 * min(1, p / 0.6), h * 0.075); t(L.nome, w * 0.16, y + h * 0.035, h * 0.066, '#fff', 'left', UI, w * 0.6); t((p * 100).toFixed(1).replace('.', ',') + ' %', w * 0.965, y + h * 0.055, h * 0.1, '#fff', 'right', SERIF, w * 0.17); t(s ? num(s[id]) : '0', w * 0.965, y + h * 0.13, h * 0.055, '#c9d6e0', 'right'); }); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(w * 0.035, h * 0.8, w * 0.93, h * 0.02); c.fillStyle = '#36c5d8'; c.fillRect(w * 0.035, h * 0.8, w * 0.93 * (s && tot ? s.todos / tot : 0), h * 0.02); t(`${s && tot ? Math.floor(s.todos / tot * 100) : 0} % dos votos contados · ${U ? U.filter(u => u.k >= 1).length : 0} de 5 assembleias`, w * 0.035, h * 0.87, h * 0.066, '#dfe9f2'); t(MESAS.map((m, i) => `${U?.[i].k >= 1 ? '✓' : U?.[i].k > 0 ? '…' : '·'} ${m[1]}`).join('   '), w * 0.035, h * 0.945, h * 0.058, '#9fb6c6', 'left', UI, w * 0.93);
    });
  }
}

