// Turno a meias: quem está online convida outras pessoas para o mesmo turno, na obra, no hipermercado ou nas entregas.
// Cada um trabalha no seu jogo com as suas mãos; o que se partilha é a lista do que há para fazer: quem pega numa coisa reserva-a,
// quem a acaba risca-a para todos, e o turno fecha quando não falta nada. Os textos são sempre estes: ninguém escreve ao outro por aqui.
//   monta(k)  a lista de quem está na cidade, para convidar      toma(de, n)  parte(f)  feito(i)  cota()  tudo()
// Estado partilhado (tj): [sessão, quem chamou, emprego, fase, convidados, semente, degrau, feitas (um bit por coisa), agora, quanto já vai (0–10), pessoas, começo, lugar, gesto]
import { OBRA, trabalha } from '../gente/ferramentas.js';
import { corpoDe } from '../gente/gestos.js';
import { segura } from '../gente/carga.js';
import { GB } from '../geo.js';
import * as THREE from 'three';
const { min, max, round, floor, hypot, sin, cos, random, PI } = Math, PEDE = 1, VEM = 2, CORRE = 3, FIM = 4, MAXG = 4, MAXD = 2, agora = () => performance.now(), hypot2 = (a, b) => hypot(a.x - b.x, a.z - b.z), inteiro = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, bits = v => { let n = 0; for (; v; v = (v & (v - 1)) >>> 0) n++; return n; };
// Gestos que se mostram aos outros: primeiro os de mãos vazias ou com ferramenta, depois (a partir de 10) o que se leva
const GESTOS = ['', 'cava', 'martela', 'reboca', 'pinta', 'mexe', 'apanha', 'pega', 'agarra'], LEVA = [];
// Os turnos dizem que coisas se podem levar, sempre pela mesma ordem
export const levaveis = L => { for (const f of L) if (!LEVA.includes(f)) LEVA.push(f); };

export class Meias {
  constructor(E, EMP) {
    const g = this.g = E.g, n = this.n = g.n; this.E = E; this.EMP = EMP; this.ks = Object.keys(EMP); this.s = null; this.pede = new Map(); this.recusa = new Map(); this.t = 0; this.ve = 0; this.dito = '';
    n.recebeDe('tj', (a, x) => this.chega(a, x)); n.ouve('jogadorSaiu', a => this.saiu(a)); for (const e of ['morto', 'detido']) n.ouve(e, () => { if (this.s && this.s.fase < CORRE) this.larga(); });
    n.dica({ id: 'ameias', grupo: 'Trabalho', titulo: 'Turno a meias', txt: 'Online, pede à chefia um <b>turno a meias</b> e convida quem está na cidade. O que um faz conta para todos.', quando: () => !!E.ao && g.rede.on && E.J === E.ao && !g.missions.run });
  }
  // ---------- Quem pode ----------
  livre() { const g = this.g; return g.rede.on && !this.s && !this.E.no && !g.missions.run && !g.n.act && !g.police.level && !g.dying && !g.cut && !g.n.dentro; }
  cala(a) { return !!this.g.n.m.papo?.mudos.has(a.id) || this.g.rede.fora.has(a.id); }
  get max() { const s = this.s; return s && s.r && /^hiper/.test(s.k) ? MAXD : MAXG; }
  // Com quem se está a trabalhar agora
  malta() { const s = this.s; return s ? this.g.rede.malta().filter(a => a.tj?.id === s.id && a.tj.fase === CORRE) : []; }
  nomes() { return this.malta().map(a => a.nome).join(' e '); }
  // ---------- Convidar ----------
  async monta(k) {
    const g = this.g, n = this.n, R = g.rede, P = this.EMP[k], r = min(1, this.E.posto(k)); if (!this.livre()) return false;
    const s = this.s = { id: random().toString(36).slice(2, 8), dono: R.eu, meu: true, k, fase: PEDE, conv: new Map(), sem: floor(random() * 1e5), r: /^hiper/.test(k) ? r : r && 1, feitas: 0, antes: 0, agora: -1, parte: 0, np: 1, ini: 0, lugar: 0, ge: 0, mao: '', eu: new Set() };
    this.publica(); const prontos = () => [...s.conv.values()].filter(c => c.e === 'vem'), h = this.h = n.menu({ titulo: 'Turno a meias', sub: () => { const q = prontos().length; return q ? `${P.nome} · ${q + 1} pessoas` : `${P.nome} · convida quem está na cidade`; }, vivo: true, voltar: 'Deixar', classe: 'lado', vazio: '', itens: () => {
      const L = R.gente().filter(a => a.e && !this.cala(a)).sort((a, b) => R.laco(b) - R.laco(a) || hypot2(a.pos, g.focus) - hypot2(b.pos, g.focus)), q = prontos().length, cheio = q + 1 >= this.max;
      return [{ nome: 'Começar o turno', desc: q ? 'O que um faz conta para todos' : 'Falta alguém aceitar', ok: q > 0, activo: q > 0, fica: true, faz: () => { s.vai = true; h.fecha(); } }, { titulo: L.length ? `Na cidade · até ${this.max} pessoas` : 'Ainda não há mais ninguém na cidade' }, ...L.slice(0, 12).map(a => { const c = s.conv.get(a.id), o = this.ocupado(a), pd = !c || c.e === 'nao'; return { nome: a.nome, desc: c?.e === 'vem' ? 'Aceitou. Vem a caminho' : c?.e === 'pede' ? 'Convite enviado…' : c?.e === 'nao' ? 'Não respondeu. Tocar para chamar outra vez' : o || (R.laco(a) && R.ponte?.aberta ? 'Amigo' : 'Tocar para convidar'), valor: c?.e === 'vem' ? 'Pronto' : '', ok: pd && !o && !cheio, fica: true, faz: () => { this.convida(a); h.refaz(); } }; }), ...(L.length ? [] : [{ nome: 'Como chamar alguém', desc: 'Pausa, depois «Amigos»: partilha o convite. Quem abrir a ligação aparece aqui', ok: false }])];
    } }); await h.espera; this.h = null; if (this.s !== s) return false;
    const L = s.vai ? prontos().filter(c => c.a.tj?.id === s.id && c.a.tj.fase === VEM).slice(0, this.max - 1) : []; if (!L.length) { this.larga(); return false; }
    s.para = L.map(c => c.a.id); s.np = L.length + 1; let T; try { T = await import('./meias_turnos.js'); } catch { g.hud.toast('Sem rede para começar o turno. Tenta outra vez', 'alerta'); } if (!T || this.s !== s) { if (this.s === s) this.larga(); return false; } T.comeco(this.E, s); s.fase = CORRE; this.publica(); if (await this.E.comeca(k, s) === false && this.s === s) this.larga(); return true;
  }
  ocupado(a) { return a.tj && a.tj.fase <= CORRE && a.tj.id !== this.s?.id ? 'Já está noutro turno' : ['', 'Está numa missão', 'Está num desafio', '', '', '', '', 'Está numa corrida'][a.e?.m?.faz | 0] || ''; }
  convida(a) { const s = this.s; if (!s?.meu || s.fase !== PEDE) return; for (const [i, c] of s.conv) if (c.e === 'nao') s.conv.delete(i); if (s.conv.size >= this.max - 1) return; s.conv.set(a.id, { a, e: 'pede', fim: agora() + 27000 }); this.g.audio.ui?.(1); this.publica(); }
  publica() { const s = this.s; this.n.poe('tj', s ? [s.id, s.dono, this.ks.indexOf(s.k), s.fase, s.meu ? (s.fase === PEDE ? [...s.conv].filter(([, c]) => c.e !== 'nao').map(([i]) => i) : s.para || 0) : 0, s.sem, s.r, s.feitas, s.agora, s.parte, s.np, s.ini, s.lugar, s.ge] : null); }
  // ---------- O que chega dos outros ----------
  le(x) {
    if (!Array.isArray(x) || x.length < 14) return null; const [id, dono, k, fase, para, sem, r, feitas, ag, parte, np, ini, lugar, ge] = x;
    if (typeof id !== 'string' || !/^[a-z0-9]{2,8}$/.test(id) || typeof dono !== 'string' || dono.length > 64 || !inteiro(k, 0, this.ks.length - 1) || !inteiro(fase, PEDE, FIM) || !inteiro(sem, 0, 1e6) || !inteiro(r, 0, 1) || !inteiro(feitas, 0, 4294967295) || !inteiro(ag, -1, 31) || !inteiro(parte, 0, 10) || !inteiro(np, 1, MAXG) || !inteiro(ini, 0, 999) || !inteiro(lugar, 0, MAXG - 1) || !inteiro(ge, 0, 60)) return null;
    return { id, dono, k: this.ks[k], fase, para: Array.isArray(para) ? para.filter(i => typeof i === 'string').slice(0, MAXG - 1) : [], sem, r, feitas, agora: ag, parte, np, ini, lugar, ge };
  }
  chega(a, x) {
    const T = agora(), q = this.le(x), v = a.tj, s = this.s, g = this.g; if (a.bot) return; if (!q) { a.tj = null; this.pede.delete(a.id); if (v && s && v.id === s.id) this.deixou(a, v); return; }
    q.t = v && v.id === q.id && v.agora === q.agora && v.parte === q.parte && v.feitas === q.feitas ? v.t : T; a.tj = q; const eu = g.rede.eu, meu = q.dono === a.id && q.para.includes(eu);
    if (q.fase === PEDE) { if (meu) this.convidado(a, q); else this.pede.delete(a.id); return; }
    this.pede.delete(a.id); if (!s || s.id !== q.id) return;
    if (s.meu && s.fase === PEDE) { const c = s.conv.get(a.id); if (c && q.fase === VEM && c.e !== 'vem') { c.e = 'vem'; g.audio.ui?.(1); this.h?.refaz(); } else if (c && q.fase === FIM) { c.e = 'nao'; this.h?.refaz(); } return; }
    if (!s.meu && s.fase === VEM && a.id === s.dono) { if (q.fase === CORRE && q.para.includes(eu)) this.arranca(a, q); else if (q.fase === FIM || q.fase === CORRE) { g.hud.toast(`${a.nome} já não precisa de ajuda neste turno`); this.larga(); } return; }
    if (s.fase !== CORRE) return; if (q.fase === FIM) { if (v?.fase === CORRE) this.deixou(a, v); return; } if (q.fase === CORRE && q.feitas) this.junta(q.feitas, a);
  }
  junta(m, a) { const s = this.s, antes = s.feitas; s.feitas = (s.feitas | m) >>> 0; if (s.feitas === antes) return; const novas = (s.feitas & ~antes) >>> 0; if (s.agora >= 0 && novas >>> s.agora & 1) s.dobro = true; s.aoFeito?.(novas, a); this.publica(); }
  saiu(a) { this.pede.delete(a.id); this.limpa(a); const v = a.tj, s = this.s; a.tj = null; if (!s || !v || v.id !== s.id) { const c = s?.conv?.get(a.id); if (c) { s.conv.delete(a.id); this.h?.refaz(); } return; } if (s.fase === PEDE) { s.conv.delete(a.id); this.h?.refaz(); } else this.deixou(a, v); }
  deixou(a, v) { const s = this.s, g = this.g; if (!s) return; if (s.fase === PEDE) { const c = s.conv?.get(a.id); if (c) { c.e = 'nao'; this.h?.refaz(); } return; } if (s.fase === VEM) { if (a.id === s.dono) { g.hud.toast(`${a.nome} desistiu do turno`); this.larga(); } return; } if (v.fase === CORRE && s.fase === CORRE && !this.tudo()) g.hud.toast(`${a.nome} saiu do turno. O que faltava fica para ${this.malta().length ? 'vocês' : 'ti'}`, 'alerta'); }
  // ---------- Ser convidado ----------
  convidado(a, q) {
    const g = this.g, T = agora(); if (this.pede.get(a.id)?.q.id === q.id) return; if (this.cala(a) || T < (this.recusa.get(a.id) || 0) || !this.livre()) return; const P = this.EMP[q.k], h = g.sky.hour; if (h < P.hor[0] - 0.2 || h >= P.hor[1]) return;
    this.recusa.set(a.id, T + 26000); if (this.E.hoje >= 2) { g.hud.toast(`${a.nome} chama-te para um turno, mas hoje já fizeste dois`); return; } this.pede.set(a.id, { a, q, fim: T + 25000 }); g.audio.tone?.(520, 780, 0.16, 0.14, 'triangle'); g.hud.toast(`${a.nome} chama-te para um turno a meias: ${P.nome}`, 'bom');
  }
  async aceita(p) {
    const g = this.g, R = g.rede, { a, q } = p, P = this.EMP[q.k]; this.pede.delete(a.id); if (!this.livre() || a.tj?.id !== q.id || a.tj.fase !== PEDE) return false; const lugar = max(1, q.para.indexOf(R.eu) + 1);
    const s = this.s = { id: q.id, dono: a.id, meu: false, k: q.k, fase: VEM, sem: q.sem, r: q.r, feitas: 0, antes: 0, agora: -1, parte: 0, np: 2, ini: 0, lugar, ge: 0, mao: '', eu: new Set(), fim: agora() + 240000, vou: true }; this.publica(); g.audio.ui?.(1);
    const b = this.E.sitio(q.k, 0.9 + 0.9 * lugar, q.k === 'mota' ? 2.6 : 1.5), F = g.focus; if (b && hypot2(b, F) > 12 && !await R.vai(() => ({ x: b.x, z: b.z, y: b.y + 0.06, yaw: b.yaw + PI }), `Chegaste a ${P.nome}`)) { if (this.s === s && s.fase === VEM) this.larga(); return false; } s.vou = false; s.onde = b; if (this.s === s && s.fase === VEM) g.hud.toast(`À espera que ${a.nome} comece o turno`); return true;
  }
  async arranca(a, q) {
    const s = this.s, g = this.g; s.fase = CORRE; s.sem = q.sem; s.r = q.r; s.np = q.np; s.ini = q.ini; s.feitas = s.antes = q.feitas; s.lugar = max(1, q.para.indexOf(g.rede.eu) + 1); this.publica();
    for (let i = 0; i < 40 && s.vou; i++) await this.n.espera(0.25); /* ainda vinha a caminho */ if (this.s !== s) return; this.n.fechaTudo(); if (this.n.dentro) await this.n.sai({ ja: true }); if (await this.E.comeca(s.k, s) === false && this.s === s) this.larga();
  }
  // ---------- O que há para fazer ----------
  // n: quantas coisas tem este turno; o que já estava feito não conta para ninguém
  lista(n, antes = 0) { const s = this.s; s.n = n; if (antes) { s.antes = (s.antes | antes) >>> 0; s.feitas = (s.feitas | antes) >>> 0; } this.publica(); }
  esta(i) { return !!(this.s.feitas >>> i & 1); }
  // Quem reservou uma coisa e não lhe mexe há muito tempo perde a vez
  deles() { const T = agora(); return new Set(this.malta().filter(a => a.tj.agora >= 0 && T - a.tj.t < 75000).map(a => a.tj.agora)); }
  livres(de = 0, n = this.s.n) { const D = this.deles(), L = []; for (let i = de; i < de + n; i++) if (!this.esta(i) && !D.has(i)) L.push(i); return L; }
  // A próxima coisa livre entre de e de + n: cada um pelo seu lugar na fila, para dois não pegarem na mesma
  toma(de, n) { const s = this.s, L = this.livres(de, n), i = L.length ? L[min(s.lugar, L.length - 1)] : -1; s.agora = i; s.parte = 0; s.dobro = false; this.publica(); return i; }
  parte(f) { const s = this.s, v = max(0, min(10, round(f * 10))); if (!s || v === s.parte) return; s.parte = v; this.publica(); }
  feito(i) { const s = this.s; if (!s) return; s.eu.add(i); s.feitas = (s.feitas | 1 << i) >>> 0; s.agora = -1; s.parte = 0; s.aoFeito?.(1 << i >>> 0, null); this.publica(); }
  tudo() { const s = this.s; return !!s?.n && bits((s.feitas & mascara(s.n)) >>> 0) >= s.n; }
  get conta() { const s = this.s, m = mascara(s.n || 0); return [bits((s.feitas & m & ~s.antes) >>> 0), s.n - bits((s.antes & m) >>> 0)]; }
  // A tua parte do trabalho: 1 quando fizeste o que te cabia
  cota() { const s = this.s; if (!s?.n) return 0; const N = max(1, this.conta[1]); return min(1, s.eu.size * s.np / N); }
  // Quanto vai cada coisa, contando com o que está a meio
  quanto(i) { const s = this.s; if (this.esta(i)) return 1; let v = s.agora === i ? s.parte / 10 : 0; for (const a of this.malta()) if (a.tj.agora === i) v = max(v, a.tj.parte / 10); return v; }
  // ---------- Decorrer ----------
  update(dt) {
    const g = this.g, n = this.n, T = agora(); if (!g.rede.on) { if (this.s && this.s.fase < CORRE) { this.h?.fecha(); this.larga(); } this.pede.clear(); }
    for (const [i, p] of this.pede) { if (T > p.fim || !g.rede.amigos.has(i) || !this.livre()) { this.pede.delete(i); continue; } if (n.accao('ameias', `Aceitar: turno com ${p.a.nome} · ${this.EMP[p.q.k].nome}`, { d: 0.15, tecla: 'G' })) this.aceita(p); break; }
    if ((this.t -= dt) > 0) return; this.t = 0.3; const s = this.s; for (const a of g.rede.amigos.values()) if (a.tjc?.larga && (!a.tj || a.tj.fase !== CORRE || !a.b?.root.visible || a.e?.c || T - a.tjc.v > 700)) this.limpa(a); if (!s) return;
    if (s.fase === PEDE) { let muda = false; for (const c of s.conv.values()) { if (c.e === 'pede' && T > c.fim) { c.e = 'nao'; muda = true; } } if (muda) { this.publica(); } if (!this.h && s.fase === PEDE && !s.vai) this.larga(); else if ((this.ve -= 0.3) <= 0) { this.ve = 1.2; this.h?.refaz(); } return; }
    if (s.fase === VEM) { if (T > s.fim || !s.vou && (g.missions.run || g.police.level || s.onde && hypot2(s.onde, g.focus) > 45)) { g.hud.toast('Ficou sem efeito o turno a meias'); this.larga(); } return; }
    const ge = this.gesto(); if (ge !== s.ge) { s.ge = ge; this.publica(); } if (s.para && !s.solto && (this.malta().length >= s.np - 1 || (s.tc = (s.tc || 0) + 0.3) > 12)) { s.solto = true; s.para = 0; this.publica(); }
    s.aoVer?.(); if (s.barra && g.missions.run && !g.cut && (!g.player.preso || g.agulha)) { const [f, N] = this.conta, q = this.nomes(); g.hud.race(null, null, null, N ? f / N : 0, `${s.barra}: ${f} de ${N}${q ? ` · com ${q.replace(/[<>&]/g, '')}` : ''}`); }
  }
  // O que se vê nas minhas mãos
  gesto() { const s = this.s, P = this.g.player, m = this.g.n.m.missoes?.m, o = m?.peso?.m, j = P.faz && P.faz.passo === P.aposPose ? P.faz.nome : s.mao; if (o?.tipo) { const i = LEVA.indexOf(o.tipo); if (i >= 0) return 10 + i; } return max(0, GESTOS.indexOf(j || '')); }
  // E o que se vê nas mãos dos outros (chamado por js/rede.js depois da pose)
  corpo(a, B, dt) {
    const g = this.g, x = a.tj, q = a.tjc ||= { pos: a.pos, st: 'idle', gone: false, aposPose: null, k: 0, w: 0 }; q._b = B; q.sp = a.sp; q.v = agora(); const k = x && x.fase === CORRE ? x.ge : 0;
    if (q.k !== k) { q.larga?.(); q.larga = null; q.aposPose = null; q.k = k; const o = { x: a.pos.x + sin(a.yaw) * 0.56, y: a.pos.y + 1.15, z: a.pos.z + cos(a.yaw) * 0.56, fiada: x?.k === 'obra' && x.ini % 10 === 1 }; if (k >= 10) { const f = LEVA[k - 10]; if (f) { const G = new GB(); f(G); const m = new THREE.Mesh(G.build(), g.M.prop); m.castShadow = true; g.scene.add(m); segura(g, q, m); q.larga = () => { m.removeFromParent(); m.geometry.dispose(); q.leva = null; }; } } else if (OBRA[GESTOS[k]]) q.larga = trabalha(g, q, GESTOS[k], o); else { const f = corpoDe(GESTOS[k]); if (f) { const S = { g, t: 0, seg: 2, o: { alvo: { ...o, y: a.pos.y + (GESTOS[k] === 'apanha' ? 0.2 : 1.15) } } }; q.aposPose = (b, d) => { S.t += d; f(b, min(1, S.t * 3), S); }; q.larga = () => { q.aposPose = null; }; } } }
    q.aposPose?.(B, dt);
  }
  limpa(a) { const q = a.tjc; if (!q) return; q.larga?.(); q.larga = null; q.aposPose = null; q.k = 0; }
  // ---------- Acabar ----------
  // Sair, a bem ou a mal: os outros ficam a saber
  larga() { const s = this.s; if (!s) return; s.fase = FIM; s.agora = -1; s.ge = 0; this.publica(); this.s = null; if (s.barra) this.g.hud.race(); this.h?.fecha(); this.h = null; if (!this.g.rede.on) this.n.poe('tj', null); else this.n.daqui(4, () => { if (!this.s) this.n.poe('tj', null); }); }
}
const mascara = n => (n >= 32 ? 4294967295 : (1 << n) - 1) >>> 0;
// Casas iguais para todos: o mesmo número dá sempre a mesma ordem
export const baralhado = (L, sem) => { const A = [...L]; let r = sem % 2147483646 + 1; for (let i = A.length - 1; i > 0; i--) { r = r * 16807 % 2147483647; const j = r % (i + 1); [A[i], A[j]] = [A[j], A[i]]; } return A; };
