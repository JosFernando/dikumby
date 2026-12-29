// A casa dos pais de quem joga: uma casa a sério na sua banda. Abrem a qualquer hora, dão de comer, contam histórias e dizem como se faz a vida:
// arranjar casa, trabalho, alguém de quem gostar. Quem aparece todas as semanas é bem recebido; quem some, ouve.
import * as T from './pais_falas.js';
import { PLACES } from '../city.js';
import { COISA } from '../lojas/lista.js';
import { zona } from '../mapa.js';
import { tira } from '../gente/falas.js';
import { gesto } from '../gente/gestos.js';
import { troca } from '../gente/troca.js';
import { familia, pessoa } from '../portas/gente.js';
import { escolheCasa } from './pedido.js';
import { rng } from '../util.js';
const { floor, random, max } = Math, MESADA = 600, POUCO = 1500;

export class Pais {
  constructor(M) { this.M = M; this.g = M.g; this.n = M.g.n; this.t = 0; this.zera(); this.n.ouve('saiu', id => { if (this.q && id === 'vizinho:' + this.q.i) this.dentroS = null; }); this.n.ouve('comeca', () => { this.q = null; this.t = 3; }); }
  // k: qual das casas perto de onde se começa; v: dias em que lá se foi; d: último dia; kz: dia da última ajuda; r: dia do último recado; c: 1 comeu lá, 2 levou prenda
  zera() { this.s = { k: 0, v: 0, d: -9, kz: -9, r: -9, c: 0 }; this.q = null; }
  get dia() { return this.M.G.d; }

  // ---------- A casa ----------
  casa() {
    const g = this.g, C = this.n.m.portas?.C; if (!C) return null; const B = this.n.m.perfil?.partida?.(), b = B?.nome || ''; if (this.q?.b === b) return this.q; const s = this.s.k ||= 1 + floor(random() * 9000);
    let i = -1; for (const z of [B || { x: -356, z: 8 }, PLACES.rangel]) if ((i = escolheCasa(g, C, z, s, 12, this.M.pedido.q?.i)) >= 0) break; if (i < 0) return null; const F = familia(C, i), q = rng(s * 13 + 7), p = C.entrada(i), P = [];
    for (const [f, chamado] of [['f', ['Mãe', 'a tua mãe']], ['m', ['Pai', 'o teu pai']]]) P.push(Object.assign(pessoa(q, f, 'kota', { casa: i, zona: F.zona, tz: 'bairro', k: P.length, chamado }), { feitio: 'alegre', rel: 3, sabe: true, saudou: true }));
    if (F.planta === 'quarto') F.planta = 't1'; for (const k of ['cama', 'sofa', 'tv', 'cozinha', 'deco']) F.niv[k] = max(1, F.niv[k]); return this.q = { b, i, x: p.x + p.nx, z: p.z + p.nz, F: { ...F, tipo: 'pais', sempre: true, meus: true, trata: this, diz: T.DIZ, P } };
  }
  deles(i) { return this.q?.i === i ? this.q.F : null; }
  get onde() { const q = this.casa(); return q && { x: q.x, z: q.z }; }
  get zona() { const q = this.casa(); return q ? zona(q.x, q.z)?.[0] || 'Luanda' : ''; }
  mapa() { const q = this.casa(); if (q) this.n.marca('pais', { x: q.x, z: q.z, simb: 'casa', letra: 'P', cor: '#2f6f9f', nome: 'Casa dos teus pais' }); }

  // ---------- À porta ----------
  txt(L, p, x) { return this.M.txt(Array.isArray(L) ? tira(L) : L, p, x); }
  primeira(p) { const S = this.s, h = this.g.sky.hour, k = p.f; return this.txt(!S.v ? T.PRIMEIRA[k] : h >= 22.5 || h < 5.5 ? T.NOITE[k] : this.dia - S.d > 2 ? T.SUMIU[k] : T.VOLTA[k], p); }
  aPorta(P) { const f = this.V.doRecado(P.F, P.p, P.e); return [...(f ? [f] : []), { t: 'Entrar', v: S => { P.entra = true; S.txt = this.txt(T.ENTRA[P.p.f], P.p); S.fim = true; } }]; }
  dentro(F, s) {
    const S = this.s, g = this.g, n = this.n, nova = !S.v; if (S.d !== this.dia) { S.v++; S.d = this.dia; } g.stats.pais = S.v; this.contacto(); n.avisa('pais', S.v); g.save(); if (nova) n.daqui(1.3, () => { if (n.dentro === s && !n.falando && !n.act) this.chegada(F, s).catch(e => n.erro('familia', e)); });
  }
  // A primeira visita: a mãe faz as três perguntas de sempre, e a resposta escolhe por onde se começa
  async chegada(F, s) {
    const { g, n } = this, p = F.P[0], e = s.quem.find(q => q.p === p)?.e, C = n.m.caminho, casa = n.m.casas?.minhas.length, a = n.m.amores?.namoro; if (!e) return;
    const v = await n.conversa('Mãe', T.CHEGADA.map(t => this.txt(t, p)), [...(casa ? [] : [{ t: 'Falta-me uma casa.', v: 'casa' }]), { t: 'Preciso de trabalhar.', v: 'trabalho' }, ...(a ? [] : [{ t: 'Ainda não tenho ninguém.', v: 'amor' }]), { t: 'Tenho é fome, mãe!', v: 'fome' }], { corpo: e, seg: 45 });
    if (!v || n.dentro !== s) return; const L = { casa: T.CASA, trabalho: T.TRABALHO, amor: T.AMOR[0].f, fome: T.FOME }[v]; await n.conversa('Mãe', L.map(t => this.txt(t, p)), null, { corpo: e }); if (v !== 'fome') C?.segue(v);
  }
  // As conversas lá dentro (js/portas/casa.js, laDentro)
  la(F, s, e, p) {
    const { g, n } = this, S = this.s, A = n.m.amores, M = n.m.lojas?.mochila || {}, C = n.m.caminho, k = p.f, o = [], diz = (t, L, x, segue) => o.push({ t, v: K => { K.txt = L.map(t => this.txt(t, p, x)); if (segue) K.depois = () => C?.segue(segue); } });
    const rec = this.V.doRecado(F, p, e); if (rec) o.push(rec); const pr = ['arroz', 'frango', 'peixef', 'oleo', 'fuba', 'feijao', 'legumes', 'ovos', 'massa', 'flores', 'pao', 'fruta', 'peixe', 'banana', 'mucua', 'bolachas', 'sardinha', 'gasosa'].find(k => M[k] > 0); if (pr && !this.V.R) o.push({ t: `Trouxe ${COISA[pr].a} para a casa`, v: K => { if (--M[pr] < 1) delete M[pr]; troca(g, e, [[pr, 1]]); S.c |= 2; K.txt = this.txt(T.PRENDA[k], p); } });
    if (g.player.money < POUCO) o.push({ t: k === 'f' ? 'Mãe, estou sem kumbu…' : 'Pai, estou sem kumbu…', v: K => { if (S.kz === this.dia) { K.txt = this.txt(T.KUMBU.ja, p); return; } S.kz = this.dia; K.txt = T.KUMBU[k].map(t => this.txt(t, p)); K.depois = () => { troca(g, e, [['notas', -1]]); n.recebe(MESADA, k === 'f' ? 'Ajuda da mãe' : 'Ajuda do pai'); }; } });
    const a = A?.namoro, b = a || (A && [...A.L.values()].filter(x => !x.so && x.num).sort((x, y) => y.af - x.af)[0]), H = this.M.s.F.length; const L = [];
    if (!n.m.casas?.minhas.length) L.push(() => diz(T.PEDE.casa[k], T.CASA, null, 'casa')); L.push(() => diz(T.PEDE.trabalho, T.TRABALHO, null, 'trabalho')); const cap = C?.missao(); if (cap) L.push(() => diz(T.PEDE.missao, T.MISSAO.map(t => t.replace('{t}', cap.t).replace('{quem}', cap.quem)), null, 'missoes'));
    L.push(H ? () => diz(T.PEDE.netos, T.NETOS[k]) : !b ? () => diz(T.PEDE.amor, T.AMOR[0][k], null, 'amor') : () => diz(this.M.ele(a?.fase >= 4 ? T.PEDE.bem : a ? T.PEDE.casar : T.PEDE.sair, b.p), T.AMOR[a?.fase >= 4 ? 3 : a ? 2 : 1][k], b.p, 'amor'));
    const i = this.vez = (this.vez || 0) + 1; for (let j = 0; j < L.length && o.length < 3; j++) L[(i + j) % L.length](); o.push({ t: 'Conta uma de antigamente', v: K => { const Q = T.HISTORIAS[k], x = Q[(this.h = (this.h ?? floor(random() * 9)) + 1) % Q.length]; K.txt = x.map(t => this.txt(t, p)); e.gesto?.(k === 'f' ? 35 : 10, 5); } }); return o.slice(0, 4);
  }
  get V() { return this.n.m.portas.V; }
  comeu() { this.s.c |= 1; }

  // ---------- Ao telemóvel ----------
  contacto() { const g = this.g, n = this.n; if (this.ct) return; this.ct = true; n.m.telemovel?.contacto({ id: 'mae', nome: 'Mãe', cor: '#2f6f9f', letra: 'M', sub: 'Atende sempre', rapidas: () => T.RAPIDAS.map(([t, R]) => ({ t, faz: () => this.txt(R) })) }); }
  recado(X) { const n = this.n; this.contacto(); this.s.r = this.dia; n.m.telemovel?.mensagem({ de: 'Mãe', id: 'mae', cor: '#2f6f9f', letra: 'M', txt: X.txt.map(t => this.txt(t)).join(' '), opcoes: X.ops.map((o, i) => ({ t: o[0], v: i })), faz: v => { const o = X.ops[v]; if (!o) return ''; if (o[2]) n.m.caminho?.segue('pais'); return this.txt(o[1]); } }); }
  update(dt) {
    const g = this.g, S = this.s; if ((this.t -= dt) > 0) return; this.t = 4; if (g.state !== 'play') return; this.mapa(); if (S.v || S.r >= 0) this.contacto(); if (g.missions.run || this.n.act || this.n.falando || this.n.dentro || g.police.level || g.menuOpen || this.dia === S.r) return;
    if (!S.v && S.r < 0) { if (g.missions.done >= 1 && g.time > 60) this.recado(T.SMS.primeira); } else if (S.v && this.dia - S.d > 3 && this.dia - S.r > 2) this.recado(T.SMS.sumiu);
  }

  // ---------- Guardar ----------
  guarda() { const S = this.s; return S.k ? [S.k, S.v, S.d, S.kz, S.r, S.c] : undefined; }
  carrega(o) { this.zera(); this.ct = false; if (!Array.isArray(o)) return; const S = this.s, n = (x, a, b, d) => (Number.isFinite(x) ? Math.min(b, max(a, x | 0)) : d); Object.assign(S, { k: n(o[0], 0, 9999, 0), v: n(o[1], 0, 9999, 0), d: n(o[2], -9, 1e5, -9), kz: n(o[3], -9, 1e5, -9), r: n(o[4], -9, 1e5, -9), c: n(o[5], 0, 3, 0) }); }
}
