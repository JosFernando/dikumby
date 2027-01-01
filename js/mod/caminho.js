// «A tua vida»: o guia do que há para fazer. No telemóvel mostra a história principal e mais cinco caminhos, com o passo seguinte de cada um; no ecrã, a linha do objectivo diz
// o passo do caminho que se está a seguir sempre que não há missão nem serviço, e as setas cor de laranja (js/rumo.js) levam até lá. Os passos estão
// em js/vida/capitulos.js e js/vida/caminhos.js.
import * as C from '../vida/caminhos.js';
import { capitulo, historia } from '../vida/capitulos.js';
import { el } from '../nucleo.js';
import { zona } from '../mapa.js';
import { fmtKz } from '../util.js';
const { hypot, round, floor } = Math, longe = d => (d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${round(d / 10) * 10} m`);
const S = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}${x}</svg>`;
export const CAMINHOS = [
  { id: 'capitulo', nome: 'A história', cor: '#c8391f', f: capitulo, i: S('<path d="M12 6.500C10 4.800 7 4.500 3.500 5v13.500c3.500-.5 6.500-.2 8.500 1.500 2-1.700 5-2 8.500-1.500V5c-3.500-.5-6.500-.2-8.500 1.500zM12 6.500V20"/>') },
  { id: 'historia', nome: 'Formar família', cor: '#a2572a', f: historia, i: S('<path d="M3 18.500h18M6.500 18.500a5.500 5.500 0 0 1 11 0M12 9V5.500M4.800 12 3 10.200M19.200 12l1.800-1.800M7.500 21.500h9"/>') },
  { id: 'missoes', nome: 'Outras missões', cor: '#d9531e', f: C.missoes, i: S('<path d="M6 21V4M6 5c4-3 7 2 12-1v9c-5 3-8-2-12 1"/>') }, { id: 'casa', nome: 'Casa', cor: '#8a5a2b', f: C.casa, i: S('<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5.5h4V20"/>') },
  { id: 'trabalho', nome: 'Trabalho', cor: '#1f7a4d', f: C.trabalho, i: S('<path d="M3.5 8h17v11.5h-17zM8.5 8V5h7v3M3.5 13h17M12 12v2.5"/>') }, { id: 'amor', nome: 'Amor e família', cor: '#b3203f', f: C.amor, i: S('<path d="M12 20C2 13 4 5 8.5 5 10.500 5 11.500 6.300 12 7.500 12.500 6.300 13.500 5 15.500 5 20 5 22 13 12 20z"/>') },
  { id: 'pais', nome: 'Os teus pais', cor: '#2f6f9f', f: C.pais, i: S('<path d="M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16.500 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM2.500 20c.5-4 3-6 6-6s5.500 2 6 6M15.500 14.500c3-.5 5.500 1.500 6 5.500"/>') },
];
const CSS = `.fone .vida{display:flex;align-items:center;gap:12px;width:100%;min-height:74px;padding:9px 11px;margin-top:7px;border-radius:16px;background:rgba(247,241,227,.1);text-align:left;font:600 15px/1.25 var(--ui)}.fone .vida:hover{background:rgba(247,241,227,.19)}.fone .vida>i{flex:none;width:44px;height:44px;padding:9px;border-radius:13px;color:#fff;background:var(--c)}.fone .vida svg{display:block;width:100%;height:100%}.fone .vida span{flex:1;min-width:0}.fone .vida strong{display:block;font-size:19px;line-height:1.15}.fone .vida small{display:block;font-size:15px;font-weight:600;color:#ffd9bd}.fone .vida small+small{font-weight:500;color:inherit;opacity:.8}.fone .vida em{flex:none;font-style:normal;font-size:13px;opacity:.85;text-align:right}.fone .vida.segue{box-shadow:inset 0 0 0 2px var(--c)}.fone .vida.curta{min-height:0;padding:6px 10px;margin:0 0 16px;background:rgba(10,24,34,.5)}.fone .vida.curta>i{width:34px;height:34px;padding:7px;border-radius:10px}.fone .vida.curta small{font-size:13px;line-height:1.1}.fone .vida.curta strong{font-size:16.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fone .vida.curta span{overflow:hidden}.toque .fone .vida.curta{margin-bottom:9px}
.fone .agora{margin:4px 0 14px;padding:14px 15px 13px;border-radius:18px;background:rgba(247,241,227,.12);box-shadow:inset 0 0 0 2px var(--c)}.fone .agora>small{display:block;font:700 13px/1 var(--ui);opacity:.75;margin-bottom:5px}.fone .agora>b{display:block;font-size:21px;line-height:1.12}.fone .agora p{margin:6px 0 0;font:500 16px/1.32 var(--ui)}.fone .agora dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0 0;font:600 15px/1.25 var(--ui)}.fone .agora dt{opacity:.65}.fone .agora dd{margin:0}.fone .agora .leva{display:block;width:100%;min-height:48px;margin-top:12px;border-radius:13px;background:var(--lat);color:#fff;font:800 18px/1 var(--ui);text-align:center}.fone .agora .leva:hover{background:var(--lat2)}.fone .agora .leva.fraco{min-height:42px;margin-top:8px;background:transparent;box-shadow:inset 0 0 0 2px rgba(247,241,227,.45);font-size:16.5px}
.fone .degrau{display:flex;gap:11px;align-items:flex-start;padding:6px 6px;font:600 16px/1.25 var(--ui)}.fone .degrau>i{flex:none;width:23px;height:23px;margin-top:-1px;border-radius:50%;border:2px solid rgba(247,241,227,.4);font:800 13px/19px var(--ui);text-align:center;font-style:normal}.fone .degrau.ok{opacity:.62}.fone .degrau.ok>i{background:#1d8a57;border-color:#1d8a57;color:#fff}.fone .degrau.ja>i{border-color:var(--c);background:var(--c);color:#fff}.fone .degrau.fut{opacity:.7}.fone .degrau em{font-style:normal;opacity:.75;font-weight:500}`;

export default class Caminho {
  constructor(g) {
    const n = g.n; this.g = g; this.n = n; this.id = 'capitulo'; this.t = 0; this.linha = null; n.estilo('caminho', CSS); g.avisos.fundo = () => this.linha; n.ouve('comeca', () => { this.t = 0.5; this.linha = null; });
    for (const q of ['missao', 'historia', 'casa', 'encontro', 'namoro', 'sogros', 'pais', 'semCasa', 'capitulo']) n.ouve(q, () => { this.t = Math.min(this.t, 1.5); });
  }
  get so() { const o = this.g.opt?.rumo; return o === false; } // desligado nas Definições
  ver(id) { const c = CAMINHOS.find(c => c.id === id); if (!c) return c; const r = c.f(this.g); /* a história chama-se como o capítulo em que se vai */ return { c: r.nome ? { ...c, nome: r.nome } : c, ...r }; }
  // Na história é o passo do capítulo em que se vai, que nem sempre é o primeiro por fazer
  passo(v) { return (v.agora >= 0 ? v.passos[v.agora] : v.passos.find(p => !p.ok)) || null; }
  // O caminho que se segue e o passo dele. Acabado o capítulo segue-se a família, e contada a história toda as outras missões
  agora() { let v = this.ver(this.id || 'capitulo'), p = v && this.passo(v); if (!p && v?.c.id === 'capitulo') { v = this.ver('historia'); p = this.passo(v); } if (!p && v?.c.id === 'historia') { v = this.ver('missoes'); p = this.passo(v); } return { v, p }; }
  // O capítulo que está à espera, para quem o quiser contar (js/familia/pais.js)
  missao() { if (this.g.missions.run) return null; const p = ['capitulo', 'historia', 'missoes'].map(id => this.passo(this.ver(id))).find(p => p?.quem && p.onde); return p ? { t: p.nome, quem: C.artigo(p.quem) + ' ' + p.quem } : null; }
  // Seguir um caminho: a linha do ecrã passa a ser a dele e as setas levam ao passo seguinte. Com o guia desligado, fica marcado no mapa
  segue(id, calado) { const g = this.g, v = this.ver(id); if (!v) return; this.id = id; this.t = 0; const p = this.passo(v), q = p?.onde; if (this.so) { if (q) g.userGoal(q.x, q.z); } else if (g.goalUser) g.userGoal(); if (!calado) g.hud.toast(p ? q ? `${g.rumo?.on === false ? 'O caminho está no mapa' : `Segue as setas ${this.so ? 'azuis' : 'cor de laranja'}`}: são ${longe(hypot(q.x - g.focus.x, q.z - g.focus.z))}` : `${v.c.nome}: ${p.t.toLowerCase()}` : `${v.c.nome}: está tudo feito`, 'bom'); g.save(); }
  // «Ir já para lá»: aparece-se ao pé, sem fazer a viagem
  vai(p) { const g = this.g; return g.rumo?.vai(p.onde, p.quem ? `Chegaste: ${C.artigo(p.quem)} ${p.quem} está aqui` : 'Chegaste'); }
  larga() { this.id = ''; this.t = 0; this.linha = null; this.g.avisos.objectivo(this.g.avisos.obQ || ''); this.g.save(); }

  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1.6; const g = this.g, A = g.avisos; if (g.state !== 'play') return; let L = null, q = null;
    if (this.id && !this.so && !g.missions.run && !this.n.act && !g.missions.taxi) { const { v, p } = this.agora(); if (p?.o) L = { t: p.o + (p.v && /^\d+ de/.test(p.v) ? ` (${p.v})` : ''), p: p.rot || `A tua vida · ${v.c.nome}`, nome: p.nome || p.t, passo: p }; /* as setas ficam sempre, também com a polícia atrás ou com um evento a decorrer: só saem numa corrida com linha própria e nos segundos da contagem da passagem de ano */ if (p?.onde && !g.linha && !(performance.now() < (A.silencio || 0))) q = this.firme(p); }
    g.guiaGoal(q); if ((L ? L.p + L.t : '') !== (this.linha ? this.linha.p + this.linha.t : '')) { this.linha = L; if (!A.obQ) A.objectivo(''); } else if (L) this.linha.passo = L.passo;
  }
  // Quando o passo é «a porta mais perto», a mais perto muda a cada esquina: só se troca de alvo se o novo ficar mesmo mais à mão
  firme(p) { const F = this.g.focus, a = this.alvo, q = p.onde, d = o => hypot(o.x - F.x, o.z - F.z); if (a && a.t === p.t && hypot(a.q.x - q.x, a.q.z - q.z) > 1 && d(a.q) > 7 && d(a.q) < d(q) * 1.7 + 6) return a.q; this.alvo = { t: p.t, q }; return q; }

  // ---------- No telemóvel ----------
  // Na página inicial, por cima das aplicações: o passo que se está a seguir
  cartao(c) {
    if (this.g.missions.run) return; const { v, p } = this.agora(); if (!p) return; const b = el('button', 'vida segue curta'), I = el('i'), s = el('span'); b.type = 'button'; b.dataset.vida = v.c.id; b.style.setProperty('--c', v.c.cor); I.innerHTML = v.c.i; s.append(el('small', '', p.cap || 'A seguir'), el('strong', '', p.nome || p.t)); b.append(I, s); b.onclick = () => this.abre(v.c.id); c.append(b);
  }
  // As linhas do cimo de «O que fazer»
  quadro(c) {
    // A meio de um capítulo com três caminhos, a primeira linha deixa mudar
    const F = this.n.m.telemovel, T = this.n.m.trilhos, m = this.n.m.missoes?.m, t = m?.q?.caminhos && T.resumo(m.q), A = this.n.m.fama; if (t) c.append(F.linha({ t: 'Mudar de caminho', d: `${m.q.t} · ${t.nome}, etapa ${t.i + 1} de ${t.n}`, classe: 'curto' }, () => { this.n.fechaPilha(); T.mudaAMeio(); })); A?.quadro(c); this.n.m.hoje?.quadro(c); this.n.m.ofensiva?.quadro(c);
    c.append(el('h3', '', 'A tua vida')); for (const { id, nome, cor, i } of CAMINHOS) { const v = this.ver(id); if (!v.passos.length) continue; const p = this.passo(v), b = el('button', 'vida' + (this.id === id && !this.so ? ' segue' : '')), I = el('i'), s = el('span'), f = v.conta?.[0] ?? v.passos.filter(p => p.ok).length; b.type = 'button'; b.dataset.vida = id; b.style.setProperty('--c', cor); I.innerHTML = i; s.append(el('strong', '', nome), el('small', '', p ? (p.cap ? `${p.cap}: ${p.t}` : p.t) : 'Tudo feito!'), el('small', '', v.estado)); b.append(I, s, el('em', '', `${f}/${v.conta?.[1] ?? v.passos.length}`)); b.onclick = () => this.abre(id); c.append(b); } if (A) c.append(F.linha({ t: 'Contactos', d: A.devem || 'Quem te conhece, e quem te deve favores', v: String(A.contactos.length), classe: 'curto' }, () => F.folha({ titulo: 'Contactos', sub: 'Quem ajudas não se esquece', constroi: k => A.lista(k) })));
  }
  abre(id) { const c = CAMINHOS.find(c => c.id === id), F = this.n.m.telemovel; const v = this.ver(id); return F.folha({ titulo: v.c.nome, sub: v.estado, constroi: (q, h) => this.mostra(q, h, id) }); }
  mostra(c, h, id) {
    const g = this.g, n = this.n, F = n.m.telemovel, v = this.ver(id), p = this.passo(v), P = g.focus, d = q => longe(hypot(q.x - P.x, q.z - P.z)), run = /^(missoes|historia)$/.test(id) && g.missions.run; h.folha.style.setProperty('--c', v.c.cor);
    if (run) { const x = el('div', 'agora'), m = n.m.missoes?.m; x.append(el('small', '', 'A meio de uma missão'), el('b', '', m?.q?.t || g.missions.list[g.missions.done]?.t || 'Missão'), el('p', '', g.avisos.obQ || 'Segue o que diz no cimo do ecrã.')); const T = n.m.trilhos, t = m?.q?.caminhos && T.resumo(m.q); /* missões com três caminhos: em que etapa se vai, e a porta para mudar */ if (t) { const D = el('dl'); D.append(el('dt', '', 'Caminho'), el('dd', '', t.nome), el('dt', '', 'Etapa'), el('dd', '', `${t.i + 1} de ${t.n}: ${t.t}`)); x.append(D); const b = el('button', 'leva fraco', 'Mudar de caminho'); b.type = 'button'; b.onclick = () => { this.n.fechaPilha(); T.mudaAMeio(); }; x.append(b); } if (g.avisos.K > 1) { const b = el('button', 'leva', 'Ver os passos todos'); b.type = 'button'; b.onclick = () => { n.fechaPilha(); g.avisos.verPassos(); }; x.append(b); } c.append(x); }
    else if (p) {
      const x = el('div', 'agora'), D = el('dl'), dl = (a, b) => D.append(el('dt', '', a), el('dd', '', b)); x.append(el('small', '', p.cap ? (p.num > 0 ? `${p.cap} de ${v.conta?.[1]}` : p.cap) : 'Agora'), el('b', '', p.t), el('p', '', p.d)); if (p.ja) dl('Agora', p.ja); if (p.quem) dl('Quem', p.quem); if (p.onde) dl('Onde', `${zona(p.onde.x, p.onde.z)?.[0] || 'Luanda'}, a ${d(p.onde)}`); if (p.hora) dl('Horas', `Das ${C.horas(p.hora[0])} às ${C.horas(p.hora[1])}`); if (p.kz) dl('Prémio', fmtKz(p.kz)); if (p.v) dl('Já vai em', p.v.replace(/^Tens /, '')); if (D.childElementCount) x.append(D);
      const bt = (t, k, f) => { const b = el('button', 'leva' + k, t); b.type = 'button'; b.onclick = f; x.append(b); }, ali = p.onde && hypot(p.onde.x - P.x, p.onde.z - P.z) < 40;
      if (p.onde && !ali) bt('Ir já para lá', '', () => { F.fecha(); this.segue(id, true); this.vai(p); }); bt(p.onde ? 'Mostrar o caminho' : p.fio ? `Escrever a ${p.fio.p.nome}` : p.vai ? `Ver ${CAMINHOS.find(q => q.id === p.vai).nome.toLowerCase()}` : 'Seguir este caminho', p.onde && !ali ? ' fraco' : '', () => { if (p.fio && !p.onde) { this.segue(id, true); F.verFio('am:' + p.fio.id); return; } if (p.vai && !p.onde) { this.abre(p.vai); return; } F.fecha(); this.segue(id); }); c.append(x);
    } else c.append(el('p', 'sub2', 'Está tudo feito neste caminho. Parabéns!'));
    if (id === 'historia' && !run && v.agora === 1 && v.pro && !n.m.historia.salta) c.append(F.linha({ t: 'Deixar a fuga para depois', d: 'Começas já vida nova na banda. A fuga fica à tua espera.', classe: 'curto' }, () => { n.m.missoes.salta(); h.refaz(); })); else if (id === 'missoes' && g.missions.fechado && !run) c.append(F.linha({ t: 'Passar já às missões da oficina', d: 'O quarto do Sô Adão continua à tua espera.', classe: 'curto' }, () => { n.m.missoes.salta(); h.refaz(); })); else if (id === 'missoes' && g.missions.done < g.missions.list.length && !n.m.missoes.esc.acto2 && !run) c.append(F.linha({ t: 'Começar já o segundo acto', d: 'É sobre a luz do bairro. O primeiro continua aberto.', classe: 'curto' }, () => { n.m.missoes.esc.acto2 = 1; n.m.missoes.t = 0; g.save(); h.refaz(); }));
    if (v.app) c.append(F.linha({ t: 'Abrir a aplicação Família', d: 'Quem conheces, a lista do pedido, a casa e os filhos', classe: 'curto' }, () => F.abreApp(v.app)));
    c.append(el('h3', '', id === 'historia' ? v.pro ? 'O prólogo e os nove passos' : 'Os nove passos' : id === 'capitulo' ? 'As missões' : 'Passo a passo')); v.passos.forEach((q, i) => { const ja = q === p, r = el('div', `degrau ${q.ok ? 'ok' : ja ? 'ja' : 'fut'}`), s = el('span', '', q.t); if (!q.ok && !ja && !v.tapa) s.append(el('em', '', ` · ${q.d.split('. ')[0].replace(/\.$/, '')}`)); r.append(el('i', '', q.ok ? '✓' : q.num || i + 1), s); c.append(r); });
    for (const o of v.mais) c.append(o.titulo ? el('h3', '', o.titulo) : F.linha({ t: o.t, d: o.d, v: o.v || (o.onde ? d(o.onde) : ''), classe: o.feito ? 'feito' : '' }, o.onde ? () => F.leva(o.onde, o.t) : null));
    if (g.rumo) c.append(F.linha({ t: 'Setas até lá', d: g.rumo.on ? 'No chão e no ecrã. Toca para as esconder' : 'Escondidas. O caminho continua no mapa', v: g.rumo.on ? 'Ligadas' : 'Desligadas', classe: 'curto' }, () => { g.rumo.liga(); h.refaz(); }));
    if (this.id === id && !this.so) c.append(F.linha({ t: 'Tirar isto do ecrã', d: 'O passo seguinte deixa de aparecer no cimo', classe: 'curto' }, () => { this.larga(); h.refaz(); }));
  }

  guarda() { return this.id === 'capitulo' ? undefined : [this.id]; }
  carrega(o) { this.id = Array.isArray(o) && (o[0] === '' || CAMINHOS.some(c => c.id === o[0])) ? o[0] : 'capitulo'; this.linha = null; this.t = 1; }
}
