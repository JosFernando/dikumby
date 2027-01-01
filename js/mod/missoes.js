// Histórias da cidade: missões que vivem lado a lado com os capítulos. Cada linha tem letra, cor e uma lista de
// missões; quem dá a missão está mesmo na rua à espera. Os guiões estão em js/missoes/*.js e as ferramentas em
// js/missoes/guiao.js. Forma de uma missão:
// { id, t, quem, look, at: [x, z] | ['sítio', dx, dz] | (c, n) => ({ x, z, yaw }), antes: [falas], sim, nao, premio,
//   hora: [de, a], cedo, repete, sempre (o «quando» vale também depois de feita), quando(g, H), noticia: [título, texto], depois(g, H), passos: [{ nome, prepara(m), faz(m) }] }
import { el } from '../nucleo.js';
import { Guiao } from '../missoes/guiao.js';
import { LINHAS, ERGUE } from '../missoes/linhas.js';
import { zona } from '../mapa.js';
import { fmtKz } from '../util.js';
const hyp = (x, z) => Math.sqrt(x * x + z * z), naHora = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b, hora = h => `${Math.floor(h)}h${h % 1 ? String(Math.round(h % 1 * 60)).padStart(2, '0') : ''}`;

export default class Missoes {
  constructor(g) {
    const n = g.n; this.g = g; this.nome = 'missoes'; this.feitas = {}; this.esc = {}; this.folha = []; this.sitios = new Map(); this.gente = new Map(); this.disp = []; this.t = 0; this.m = null; this.sossego = {}; for (const L of LINHAS) L.salas?.(n);
    n.dica({ id: 'saltar-fala', grupo: 'Missões', titulo: 'Legendas', txt: '<b>J</b> passa à fala seguinte. Numa conversa é o <b>E</b>.', toque: 'Toca no texto para passar à fala seguinte.' });
    n.dica({ id: 'historias', grupo: 'Missões', titulo: 'Gente com histórias', txt: 'Os símbolos coloridos no mapa são gente com missões. Chega perto e carrega em <b>E</b>.', toque: 'Os símbolos coloridos no mapa são gente com missões. Chega perto e toca no aviso.', quando: () => this.disp.length > 0 && !g.missions.run && g.stats.tut?.['andar'] !== undefined });
    n.app({ id: 'historias', nome: 'Histórias', cor: '#d9531e', letra: 'H', ordem: 14, abre: (c, h) => this.mostra(c, h) });
    n.app({ id: 'folha', nome: 'Folha do Cacimbo', cor: '#efe6d0', letra: 'F', ordem: 32, abre: c => this.jornal(c) });
    n.ouve('missao', () => { this.t = 0; }); const b = document.getElementById('phist'); if (b) { b.hidden = false; b.onclick = () => { if (!g.n.m.caminho || !g.n.m.telemovel?.dePausa('fazer')) this.abre(); }; }
  }
  // ---------- Onde está cada pessoa ----------
  onde(q) {
    let s = this.sitios.get(q.id); if (s) return s; const g = this.g, c = g.city, a = typeof q.at === 'function' ? q.at(c, g.n) : q.at; let x = -351, z = 18; if (Array.isArray(a)) { if (typeof a[0] === 'string') { const p = g.n.sitio(...a[0].split('|')); if (p) { x = p.x + (a[1] || 0); z = p.z + (a[2] || 0); } } else [x, z] = a; } else if (a) ({ x, z } = a);
    const l = q.exacto ? null : c.acha(x, z, 0.8, 48); s = l || { x, z, y: a?.y ?? c.ground(x, z) }; if (a?.y !== undefined) s.chao = a.y; if (a?.yaw !== undefined) s.yaw = a.yaw; else { const e = g.traffic.roads.nearestEdge(s.x, s.z); s.yaw = e ? Math.atan2(e.x - s.x, e.z - s.z) : 0; } this.sitios.set(q.id, s); return s;
  }
  zonaDe(q) { const s = this.onde(q); return zona(s.x, s.z)?.[0] || 'Luanda'; }
  // ---------- O que há para fazer agora ----------
  calcula() {
    const g = this.g, D = []; for (const L of LINHAS) { if (L.quando && !L.quando(g, this)) continue; const d0 = D.length; let velha = null; for (const q of L.missoes) { const f = this.feitas[q.id]; /* capítulo que já ficou para trás num jogo antigo: só se oferece quando não há outro à espera */ if (!f && L.passada?.(g, q)) { if (!velha && (!q.quando || q.quando(g, this))) velha = q; continue; } if (f && !(q.repete && (this.sossego[q.id] || 0) < g.time)) continue; if (!f || !q.repete || q.sempre) { if (q.quando && !q.quando(g, this)) { if (L.solta) continue; break; } } D.push({ L, q, nova: !f }); if (!L.solta && !f) break; } if (velha && D.length === d0) D.push({ L, q: velha, nova: true }); } return D;
  }
  reve() {
    for (const L of LINHAS) L.passa?.(this.g, this); const g = this.g, n = g.n, D = this.calcula(), so = (n.m.caminho?.id === 'historia' && D.find(d => d.L.historia && !d.L.guarda && d.nova)) || D.find(d => d.L.guarda); /* quem dá o capítulo em que se vai tem o sítio só para si; quem escolheu seguir a família tem-no para essa */ if (so) { const o = this.onde(so.q); for (let i = D.length; i--;) { const s = D[i] !== so && this.sitios.get(D[i].q.id); if (s && hyp(o.x - s.x, o.z - s.z) < 11) D.splice(i, 1); } } const ids = new Set(D.map(d => d.q.id)), F = g.focus; for (const d of this.disp) if (!ids.has(d.q.id)) { n.tira('mis:' + d.q.id); this.largaGente(d.q.id); }
    const antes = new Set(this.disp.map(d => d.q.id)); this.disp = D; let conta = 0;
    for (const d of D) { const { L, q } = d; if (!antes.has(q.id)) { if (!this.sitios.has(q.id) && conta++ > 0) { this.disp = this.disp.filter(k => k !== d); continue; } const s = this.onde(q); if (so && so !== d) { const o = this.onde(so.q); if (hyp(o.x - s.x, o.z - s.z) < 11) { this.disp = this.disp.filter(k => k !== d); continue; } } n.lugar({ id: 'mis:' + q.id, x: s.x, z: s.z, r: 2.8, semPolicia: true, anel: L.cor, texto: () => `Falar com ${q.quem} · ${q.t}`, faz: () => this.convida(d), quando: () => !g.missions.run && !n.act && !this.ocupado, marca: { letra: L.letra, cor: L.cor, nome: q.t, so: L.principal ? undefined : 'perto', quando: () => !g.missions.run } }); }
      const s = this.onde(q), D2 = hyp(s.x - F.x, s.z - F.z), e = this.gente.get(q.id); if (D2 < 62 && (!e || e.gone) && !g.missions.run) { const p = g.peds.spawn({ pos: g.focus.clone().set(s.x, s.y, s.z), look: q.look || 'p0', set: { keep: true, friend: true, st: 'idle', yaw: s.yaw, face: true, wt: 1e9, variante: q.v ?? 0, escala: q.escala ?? 1, ...(s.chao !== undefined && { chao: s.chao }) } }); if (p) { p.yaw = s.yaw; p.nomeM = q.quem; this.gente.set(q.id, p); } } else if (e && D2 > 90 && !g.missions.run) this.largaGente(q.id); }
  }
  largaGente(id) { const e = this.gente.get(id); this.gente.delete(id); if (e && !e.gone) { if (hyp(e.pos.x - this.g.focus.x, e.pos.z - this.g.focus.z) > 45) this.g.peds.remove(e); else { e.keep = false; e.friend = false; e.wt = 2; e.t = 0; } } }
  // ---------- Convite e começo ----------
  async passaTempo(h) { const g = this.g; g.fade(1); await g.n.espera(0.9); g.sky.so(h); await g.n.espera(0.5); g.fade(0); }
  async convida({ L, q }) {
    if (this.ocupado) return; this.ocupado = true; const n = this.g.n, e = this.gente.get(q.id); let r = 0;
    try { if (q.hora && !naHora(this.g.sky.hour, q.hora)) { r = await n.conversa(q.quem, q.cedo || `Isso só se faz a partir das ${hora(q.hora[0])}.`, [{ t: `Esperar até às ${hora(q.hora[0])}`, v: 1 }, { t: 'Volto depois', v: 0 }], { corpo: e }); if (r !== 1) return; await this.passaTempo(q.hora[0] + 0.02); }
      const f = this.feitas[q.id] ? q.outra || q.antes : q.caminhos && n.m.trilhos?.aMeio(q.id) ? q.volta || q.antes : q.antes; r = await n.conversa(q.quem, typeof f === 'function' ? f(this.g, this) : f, [{ t: q.sim || 'Conta comigo', v: 1 }, { t: q.nao || 'Agora não', v: 0 }], { corpo: e, seg: 60 }); } finally { this.ocupado = false; } if (r === 1) { if (q.caminhos && n.m.trilhos) n.m.trilhos.abre(L, q); else this.corre(L, q); }
  }
  async corre(L, q, desde = 0, dados) {
    const g = this.g, n = g.n, M = g.missions; if (M.run || g.rede?.corrida || n.act || g.dying) { g.hud.toast('Acaba primeiro o que tens em mãos', 'alerta'); return false; }
    if (!q.passos && q.traz) { /* os passos vêm num ficheiro à parte, pedido quando se chega ao pé */ try { q.passos = (await q.traz()).passos; } catch { g.hud.toast('Sem rede para começar a missão. Tenta outra vez.', 'alerta'); return false; } if (M.run) return false; }
    const m = this.m = new Guiao(this, L, q); if (dados) m.d = dados; M.run = { mis: q.id, salas: q.salas, deixa: q.deixa }; M.guards = []; M.start.visible = false; M.endTaxi(); g.setRoute(); m.quem = this.gente.get(q.id); if (m.quem?.gone) m.quem = null; g.hud.banner(q.t, (L.guarda ? `Capítulo ${L.num || 1} · ${L.nome}` : L.historia && n.m.historia?.rotulo(q.id)) || L.nome); g.audio.ui(1); let ok = false, porque = 'Algo correu mal', vira = null; const T = q.caminhos && n.m.trilhos;
    try { for (let i = desde; i < q.passos.length; i++) { const s = q.passos[i]; m.passo = i; T?.etapa(q, m, i); if (i && i === desde) await m.corta(null, () => s.prepara?.(m)); await (s.faz || s)(m); } ok = true; } catch (e) { if (T && (vira = T.virou(e))) porque = ''; else if (M.falha(e)) porque = e.message || 'Ficou por fazer'; else n.erro('missão ' + q.id, e); }
    const kz = ok ? n.ganho((typeof q.premio === 'function' ? q.premio(m) : q.premio || 0) + m.bonus) : 0, passo = m.passo, d = Object.fromEntries(Object.entries(m.d).filter(([, v]) => typeof v !== 'object')), seg = ok && q.segue && L.missoes.find(k => k.id === q.segue && !this.feitas[k.id]); /* a que vem colada a esta começa às escuras, sem se ver desmontar nada */ if (seg) { g.fade(1); await n.espera(0.7); } m.limpa(); this.m = null; M.finish(); if (seg) g.fade(1); this.largaGente(q.id); this.sossego[q.id] = g.time + 240; this.t = 0; if (vira) { await T.troca(L, q, vira, d); return false; }
    if (ok) { const nova = !q.avulsa && !this.feitas[q.id]; if (!q.avulsa) { this.feitas[q.id] = (this.feitas[q.id] || 0) + 1; g.stats.historias = Object.keys(this.feitas).length; } T?.acabou(q); g.player.money += kz; g.audio.success(); g.hud.banner(q.fim || 'Missão cumprida', `${q.t}${kz ? ' · +' + fmtKz(kz) : ''}`, 'bom'); if (q.noticia && nova) this.publica(...(typeof q.noticia === 'function' ? q.noticia(this) : q.noticia)); try { q.depois?.(g, this); } catch (e) { n.erro('missão ' + q.id, e); } n.avisa('historia', q.id, this.esc); } else { g.audio.fail(); g.hud.banner('Não deu', porque, 'mau'); this.oferece(L, q, passo, d, porque); }
    if (seg) { g.player.preso = true; n.daqui(2, () => { g.player.preso = false; if (!g.dying) this.corre(L, seg).then(r => { if (r === false && !M.run && !g.dying) g.fade(0); }); }); }
    g.save(); return ok;
  }
  // Depois de falhar: tentar a partir do ponto onde ia, do princípio, ou deixar
  async oferece(L, q, passo, d, porque) {
    if (q.semVolta) return;
    const g = this.g, n = g.n; await n.espera(2.2); /* as estrelas que a própria missão pôs não podem tapar o «tentar daqui» */ if (q.perdoa && g.police.level && !g.dying && !g.missions.run) g.police.clearAll?.(); for (let i = 0; i < 80 && (g.dying || g.menuOpen || n.falando || g.cut); i++) await n.espera(0.4); if (g.missions.run || g.state !== 'play' || g.police.level) { if (g.police.level) g.hud.toast(`${q.quem} continua à tua espera`); return; }
    const nome = q.passos[passo]?.nome; n.menu({ titulo: q.t, sub: porque, voltar: 'Deixar para depois', itens: [...(passo > 0 ? [{ nome: 'Tentar a partir daqui', desc: nome || `Parte ${passo + 1} de ${q.passos.length}`, faz: () => this.corre(L, q, passo, d) }] : []), { nome: passo > 0 ? 'Recomeçar do princípio' : 'Tentar outra vez', faz: () => this.corre(L, q) }, ...(q.caminhos && n.m.trilhos ? [{ nome: 'Mudar de caminho', desc: 'Há outras maneiras de lá chegar', faz: () => { n.daqui(0.1, () => n.m.trilhos.abre(L, q)); } }] : [])] });
  }
  // ---------- Jornal da cidade ----------
  publica(titulo, txt = '') { this.folha.unshift({ t: String(titulo).slice(0, 90), x: String(txt).slice(0, 320), d: Math.floor((this.g.stats.dias || 0)) }); this.folha.length = Math.min(this.folha.length, 16); const M = this.g.n.m; M.musica?.noticia?.(titulo); if (M.telemovel?.mensagem) M.telemovel.mensagem({ de: 'Folha do Cacimbo', txt: titulo, id: 'folha' }); else this.g.hud.toast('Folha do Cacimbo: ' + titulo); }
  jornal(c) { const h = el('div', 'folha'); h.append(el('h3', '', 'Folha do Cacimbo')); if (!this.folha.length) h.append(el('p', '', 'Ainda não há notícias tuas.')); for (const f of this.folha) { const a = el('article'); a.append(el('strong', '', f.t), el('p', '', f.x)); h.append(a); } c.append(h); }
  // ---------- Lista, para o telemóvel, a pausa e o guia ----------
  lista() { const g = this.g, P = g.player.pos, M = g.missions, k = M.capitulo, O = []; if (k) O.push({ id: 'capitulo', linha: M.rotulo(), letra: 'M', cor: '#36c5d8', t: k.t, quem: 'Tio Beto', x: k.at[0], z: k.at[1], principal: true }); for (const { L, q, nova } of this.calcula()) { const s = this.sitios.get(q.id) || this.onde(q); O.push({ id: q.id, linha: L.nome, letra: L.letra, cor: L.cor, t: q.t, quem: q.quem, x: s.x, z: s.z, principal: !!L.principal, hist: !!L.historia, cap: L.guarda ? `Capítulo ${L.num || 1} · ${L.nome}` : '', nova, zona: this.zonaDe(q), hora: q.hora }); } for (const o of O) o.d = hyp(o.x - P.x, o.z - P.z); return O.sort((a, b) => !!b.cap - !!a.cap || !!b.hist - !!a.hist || (b.principal - a.principal) || a.d - b.d); }
  leva(o) { this.g.userGoal(o.x, o.z); this.g.hud.toast(`${o.t}: ${this.g.rumo?.frase() || 'segue as setas azuis'}`); }
  mostra(c, h) {
    const L = this.lista(), n = this.g.n, M = this.g.missions; if (M.fechado) c.append(n.linha({ nome: 'Passar já às missões da oficina', desc: 'O quarto do Sô Adão continua à tua espera.', cor: '#36c5d8', faz: () => { this.salta(); h.refaz(); } }, h)); else if (M.done < M.list.length && !this.esc.acto2) c.append(n.linha({ nome: 'Começar já o segundo acto', desc: 'O segundo acto é sobre a luz do bairro. O primeiro continua aberto.', cor: '#e6b422', faz: () => { this.esc.acto2 = 1; this.t = 0; this.g.save(); h.refaz(); } }, h)); if (!L.length) c.append(el('p', '', 'Por agora ninguém precisa de ti.')); let g0 = ''; for (const o of L) { const gr = o.cap || o.hist ? o.cap || 'Formar família' : o.principal ? 'Outras missões' : 'Na banda'; if (gr !== g0) c.append(n.linha({ titulo: g0 = gr })); c.append(n.linha({ nome: o.t, desc: `${o.quem}${o.zona ? ' · ' + o.zona : ''} · ${o.linha}${o.hora ? ' · a partir das ' + hora(o.hora[0]) : ''}`, valor: o.d > 950 ? (o.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(o.d) + ' m', cor: o.cor, faz: () => this.leva(o) }, h)); } const nf = Object.keys(this.feitas).length; if (nf) c.append(el('p', 'sub2', `${nf} ${nf === 1 ? 'história contada' : 'histórias contadas'}.`));
  }
  salta() { this.esc.salto = 1; this.t = 0; this.g.save(); }
  abre() { return this.g.n.painel({ titulo: 'Histórias', sub: 'Escolhe uma e o mapa leva-te lá', constroi: (c, h) => this.mostra(c, h) }); }
  // ---------- Ciclo ----------
  update(dt) { this.m?.passa(dt); if ((this.t -= dt) <= 0) { this.t = 0.7; this.reve(); } }
  guarda() { return { f: this.feitas, e: this.esc, n: this.folha }; }
  carrega(o) { o = o && typeof o === 'object' ? o : {}; const ids = new Set(LINHAS.flatMap(L => L.missoes.map(q => q.id))); this.feitas = {}; for (const k in o.f || {}) if (ids.has(k) && o.f[k] > 0) this.feitas[k] = Math.min(999, o.f[k] | 0) || 1; this.esc = {}; for (const k in o.e || {}) if (/^[\w-]{1,24}$/.test(k) && ['string', 'number', 'boolean'].includes(typeof o.e[k])) this.esc[k] = o.e[k]; this.folha = Array.isArray(o.n) ? o.n.filter(f => f && typeof f.t === 'string').slice(0, 16).map(f => ({ t: f.t.slice(0, 90), x: String(f.x || '').slice(0, 320), d: f.d | 0 })) : []; for (const d of this.disp) { this.g.n.tira('mis:' + d.q.id); this.largaGente(d.q.id); } this.disp = []; this.t = 0; for (const L of LINHAS) L.carrega?.(this.g, this); }
}
export function constroi(c) { for (const L of ERGUE) L.constroi?.(c); }
