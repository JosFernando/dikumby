// Pedir a mão à moda da banda: a carta que se manda escrever, o pano para a mãe, as três gasosas e o envelope. Depois bate-se à porta da
// família, que mora numa casa a sério do bairro, e senta-se à mesa: o tio lê a carta, a mãe vê o pano, contam-se as notas, fazem-se perguntas.
import * as THREE from 'three';
import * as T from './falas.js';
import { ALTO } from '../interior.js';
import { GB, col } from '../geo.js';
import { PLACES } from '../city.js';
import { PRENDAS } from '../gente/amores_gente.js';
import { POSE } from '../gente/poses.js';
import { garrafa } from '../gente/moveis.js';
import { tira } from '../gente/falas.js';
import { troca } from '../gente/troca.js';
import { Mesa, MESAS } from '../portas/mesa.js';
import { familia, pessoa, trato } from '../portas/gente.js';
import { aberta } from '../portas/ramos.js';
import { G as FG } from '../physics.js';
import { LISTA } from '../mod/casas.js';
import { fmtKz, rng } from '../util.js';
// As lojas onde se trata de tudo o que o pedido leva
const TRATA = ['fotos', 'livros', 'roupa'];
const { abs, hypot, max, min, sin, cos, PI, random } = Math, ENVELOPE = 5000, CARTA = 500, PANO = 2500, GASOSA = 200, pausa = ms => new Promise(r => setTimeout(r, ms)), entre = (h, a, b) => h >= a && h < b;
export const baralha = L => L.map(o => [random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
const soma = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

// Da porta ao passeio anda-se a direito, sem muro pelo meio nem um degrau alto à soleira
const aPe = (g, R, p) => { const e = R.nearestEdge(p.x, p.z), dx = e.x - p.x, dz = e.z - p.z, d = hypot(dx, dz) || 1, f = max(0, d - e.e.hw - 0.3); if (abs(g.city.ground(p.x + p.nx, p.z + p.nz) - p.y) > 0.32) return false; if (g.phys.steps < 3) return true; for (const s of [-0.5, 0, 0.5]) { const x = p.x + p.nx * 0.5 - dz / d * s, z = p.z + p.nz * 0.5 + dx / d * s; if (g.phys.cast(x, p.y + 0.75, z, dx / d, 0, dz / d, f, FG.RAY_STATIC)) return false; } return true; };

// Uma casa a sério perto de z, com sala que chegue para uma mesa e porta virada para a rua. s escolhe entre as mais perto; fora: a que já tem outra família
export function escolheCasa(g, C, z, s, quantas = 6, fora = -1) {
  const R = g.traffic.roads, L = []; for (const r of [320, 800]) { C.casas.forEach((H, i) => { if (!H.n || H.st === 6 || H.a * H.b < 48 || i === fora) return; const d = hypot(H.x - z.x, H.z - z.z); if (d < 18 || d > r) return; const p = C.entrada(i), e = p && R.nearestEdge(p.x, p.z); if (!e || e.d > 17 || (e.x - p.x) * p.nx + (e.z - p.z) * p.nz < 0) return; L.push([d * 0.25 + e.d * 3, i]); }); if (L.length) break; }
  if (!L.length) return -1; L.sort((x, y) => x[0] - y[0]); const k = s % min(quantas, L.length); for (let j = 0; j < L.length; j++) { const i = L[(k + j) % L.length][1]; const p = C.entrada(i, true); if (p && aPe(g, R, p)) return i; } return L[k][1];
}

export class Pedido {
  constructor(M) { this.M = M; this.g = M.g; this.n = M.g.n; this.q = null; }

  // ---------- A casa da família ----------
  // Sempre a mesma para cada pessoa: das mais perto de onde ela mora, com sala que chegue para uma mesa e porta virada para a rua
  casa(a = this.M.a) {
    const g = this.g, C = this.n.m.portas?.C; if (!a || !C) return null; if (this.q?.id === a.id) return this.q; const s = soma(a.id), i = escolheCasa(g, C, PLACES[a.mora] || PLACES.rangel, s, 6, this.M.pais?.q?.i); if (i < 0) return null; const B = familia(C, i), q = rng(s * 13 + 5), p = C.entrada(i), o = { casa: i, zona: B.zona, tz: 'bairro' }, P = [];
    for (const [f, idade, x] of [['f', 'kota', { titulo: 'Mamã' }], ['m', 'kota', { titulo: 'Tio' }], [q() < 0.5 ? 'f' : 'm', 'jovem', {}]]) { let k; for (let j = 0; j < 12; j++) { k = pessoa(q, f, idade, { ...o, ...x, k: P.length }); if (k.nome !== a.p.nome && k.look !== a.p.look && !P.some(w => w.nome === k.nome || w.look === k.look)) break; } P.push(k); }
    if (a.id === 'lueji') Object.assign(P[0], { nome: 'Joaquina', look: 'mama5', v: 0 }); /* a mãe que já se conhece da história */ P[0].feitio = 'alegre'; P[1].feitio = 'sabio'; if (B.planta === 'quarto') B.planta = 't1'; return this.q = { id: a.id, i, x: p.x + p.nx, z: p.z + p.nz, F: { ...B, tipo: 'sogros', sempre: true, trata: this, P } };
  }
  deles(i) { const q = this.q; return q && q.i === i && this.M.a ? q.F : null; }

  // ---------- O que é preciso levar ----------
  lista() {
    const n = this.n, M = this.M, k = n.m.lojas?.mochila?.gasosa || 0; return [
      { k: 'carta', t: 'Carta do pedido', falta: 'a carta', ok: !!M.s.carta, d: `Nas lojas de fotos, de livros e de roupa · ${fmtKz(CARTA)}` }, { k: 'pano', t: 'Pano para a mãe', falta: 'o pano', ok: (n.m.amores?.saco.pano || 0) > 0, d: `Nas mesmas lojas e nas bancas de flores · ${fmtKz(PANO)}` },
      { k: 'gasosa', t: 'Três gasosas', falta: k === 2 ? 'uma gasosa' : k === 1 ? 'duas gasosas' : 'as três gasosas', ok: k >= 3, d: k && k < 3 ? `Numa cantina ou nas mesmas lojas · já tens ${k}` : 'Numa cantina ou nas mesmas lojas' }, { k: 'kz', t: `Envelope com ${fmtKz(ENVELOPE)}`, falta: 'kumbu para o envelope', ok: n.tem(ENVELOPE), d: 'Leva-se na mão, não se manda pelo telemóvel' }];
  }
  falta() { const L = this.lista().filter(i => !i.ok).map(i => i.falta); return L.length > 1 ? L.slice(0, -1).join(', ') + ' e ' + L[L.length - 1] : L[0] || ''; }
  // O sítio mais perto onde se arranja o que falta
  onde(k) { const g = this.g, P = g.focus, S = this.n.m.portas?.L || [], tipos = { carta: TRATA, pano: TRATA, gasosa: [...TRATA, 'cantina'] }[k]; if (!tipos) return null; const L = S.filter(l => tipos.includes(l.t)), A = L.filter(l => aberta(l, g.sky.hour)); let b = null, m = 1e9; for (const l of A.length ? A : L) { const d = hypot(l.x - P.x, l.z - P.z); if (d < m) { m = d; b = l; } } return b && { x: b.x, z: b.z }; }
  get aberto() { const M = this.M; return M.a?.fase === 3 && M.s.ped; }
  // Ao balcão das lojas (js/portas/servicos.js)
  balcao(k, s, l) {
    const n = this.n; if (!TRATA.includes(l.t)) return; const [x, z] = s.ao;
    k.lugar({ id: 'pedido:' + l.id, x, z, r: 2.1, tecla: 'T', texto: 'Tratar das coisas do pedido', quando: () => !!this.aberto && this.lista().some(i => !i.ok && i.k !== 'kz'), faz: () => this.trata(s).catch(e => n.erro('familia', e)) });
  }
  // Um balcão só chega para a lista toda: a carta, o pano e as gasosas, uma coisa de cada vez
  async trata(s) {
    const { n, M } = this, w = trato(s.p); for (let k = 0; k < 6; k++) {
      const L = this.lista().filter(i => !i.ok && i.k !== 'kz').map(i => i.k), g3 = 3 - (n.m.lojas?.mochila?.gasosa || 0), O = []; if (!L.length || !this.aberto) return;
      if (L.includes('carta')) O.push({ t: `A carta · ${fmtKz(n.preco('servico', CARTA))}`, v: 'carta', ok: n.tem(n.preco('servico', CARTA)) }); if (L.includes('pano')) O.push({ t: `O pano para a mãe · ${fmtKz(n.preco('roupa', PANO))}`, v: 'pano', ok: n.tem(n.preco('roupa', PANO)) });
      if (L.includes('gasosa')) O.push({ t: `${['', 'Uma gasosa', 'Duas gasosas', 'Três gasosas'][g3]} · ${fmtKz(n.preco('comida', GASOSA) * g3)}`, v: 'gasosa', ok: n.tem(n.preco('comida', GASOSA) * g3) });
      const v = await n.conversa(w, [M.txt(tira(k ? T.LOJA.mais : T.LOJA.ola), s.p)], [...O, { t: 'Por agora é tudo', v: '' }], { corpo: s.e, seg: 40 }); if (!v) return; const antes = L.length; await this[v](s, g3); if (this.lista().filter(i => !i.ok && i.k !== 'kz').length === antes) return;
    }
  }
  async gasosa(s, q = 3) { const { n, g } = this, kz = n.preco('comida', GASOSA) * q, mo = n.m.lojas.mochila; if (!n.paga(kz, null, true)) return; mo.gasosa = min(99, (mo.gasosa || 0) + q); if (s.e) troca(g, s.e, [['notas', 1]]); g.audio.ui?.(1); g.save(); this.conta('As gasosas vão na mochila'); await n.espera(0.5); }
  async carta(s) {
    const { n, M, g } = this, p = s.p, w = trato(p), kz = n.preco('servico', CARTA), af = t => M.txt(t, p); if (!n.tem(kz)) { g.hud.toast(`A carta custa ${fmtKz(kz)}`, 'alerta'); return; }
    const a = await n.conversa(w, [af(T.LOJA.carta[0])], [...T.ABRE.map((x, i) => ({ t: x[0], v: i })), { t: 'Fica para depois', v: -1 }], { corpo: s.e, seg: 30 }); if (!(a >= 0)) return; const b = await n.conversa(w, [`«${af(T.ABRE[a][1])}»`, af(T.LOJA.carta[1])], T.PROMETE.map((x, i) => ({ t: x[0], v: i })), { corpo: s.e, seg: 30 }); if (!(b >= 0) || !n.paga(kz, null, true)) return;
    M.s.carta = [a, b]; if (s.e) troca(g, s.e, [['notas', 1], ['panfleto', -1]]); g.audio.success?.(); g.save(); await n.conversa(w, [`«${af(T.PROMETE[b][1])}»`, af(T.LOJA.carta[2])], null, { corpo: s.e }); this.conta('A carta já está contigo');
  }
  async pano(s) { const { n, M, g } = this, p = s.p, kz = n.preco('roupa', PANO); if (!n.paga(kz, null, true)) return; n.m.amores.saco.pano = min(3, n.m.amores.saco.pano + 1); if (s.e) troca(g, s.e, [['notas', 1], [PRENDAS.pano[2], -1]]); g.save(); await n.conversa(trato(p), T.LOJA.pano.map(t => M.txt(t, p)), null, { corpo: s.e }); this.conta('O pano já está contigo'); }
  conta(t) { const f = this.falta(); this.g.hud.toast(f ? `${t}. ${this.verbo(f)} ${f}` : `${t}. Tens tudo!`, 'bom'); }
  verbo(f) { return /^(as|duas) | e |,/.test(f) ? 'Faltam' : 'Falta'; }

  // ---------- À porta da família ----------
  primeira(p) { const M = this.M; return M.txt(tira(M.s.visto ? T.PORTA.sogros : T.PORTA.primeira), p); }
  aPorta(P) {
    const { g, M } = this, { F, p } = P, a = M.a, h = g.sky.hour, o = [], entra = (S, L, k) => { P.entra = true; P.pedido = k; S.txt = M.txt(tira(L), p); S.fim = true; }; M.s.visto = 1; if (!a) return o;
    if (M.s.malas) o.push({ t: M.ele(T.PAZ.pede), v: S => entra(S, T.PAZ.mae, 'paz') }); else if (this.aberto) { const f = this.falta(); o.push(f ? { t: T.PORTA.falo, v: S => { S.txt = M.txt(tira(T.PORTA.falta).replace('falta {falta}', `${this.verbo(f).toLowerCase()} ${f}`).replace('{falta}', f), p); } } : { t: T.PORTA.vim, v: S => { if (!entre(h, 8, 21.6)) { S.txt = M.txt(T.PORTA.tarde, p); return; } entra(S, T.PORTA.entra, 'pedido'); } }); }
    if (g.missions.run) return this.aberto || M.s.malas ? [{ t: this.aberto ? T.PORTA.vim : M.ele(T.PAZ.pede), v: S => { S.txt = M.txt(tira(T.PORTA.missao), p); } }] : []; o.push({ t: 'Posso entrar um bocado?', v: S => entra(S, T.PORTA.sogros) }, this.n.m.portas.V.agua(F, p, P.e)); return o;
  }
  dentro(F, s, k) { if (k === 'pedido') this.cerimonia(F, s).catch(e => this.n.erro('familia', e)); else if (k === 'paz') this.paz(F, s).catch(e => this.n.erro('familia', e)); else this.g.n.avisa('sogros', F.i); }
  // A pessoa que namora connosco está lá dentro
  traz(s, x, z, yaw = 0) { const { g, n, M } = this, a = M.a, p = a.p; M.larga(); const q = s.mundo(x, 0, z), e = g.peds.spawn({ pos: q, look: p.look, set: { keep: true, friend: true, intocavel: true, st: 'idle', chao: ALTO, sala: s.id, variante: p.v, escala: p.escala, wt: 1e9, yaw, semCesto: true } }); if (!e) return null; n.m.gente.pes.liga(e, p); e.idade = p.idade; e.serve = () => []; s.gente.push(e); return e; }

  // ---------- À mesa ----------
  async cerimonia(F, s) {
    const { g, n, M } = this, a = M.a, o = s.oc, Q = i => s.quem.find(q => q.p === F.P[i])?.e, mae = Q(0), tio = Q(1), irma = Q(2); let fim = false, pts = 0; if (!mae || !tio || !n.comeca('pedido', () => { fim = true; })) return; const [Pm, Pt] = F.P, X = new Mesa(g, s, F.planta, o.lug), C = s.O, coisas = [], S = M.s, [ca, cb] = S.carta; let som = null;
    const vivo = () => !fim && n.dentro === s && !g.dying, fala = async (p, e, t, ve) => { if (!vivo()) return; if (ve) X.ve(ve); await M.fala(p, e, t); }, L = (t, p) => M.txt(tira(t), p), poe = f => { const b = new GB(); f(b); const m = new THREE.Mesh(b.build(), g.M.prop); m.position.set(C.x + X.m[0], ALTO + 0.765, C.z + X.m[1]); m.rotation.y = X.m[2]; g.scene.add(m); coisas.push(m); return m; };
    const pergunta = async ([quem, t, R]) => { if (!vivo()) return; const p = quem === 'tio' ? Pt : Pm, e = quem === 'tio' ? tio : mae; X.ve('eles'); const v = await M.pergunta(p, e, M.txt(t, p), R); if (!vivo()) return; const r = R[v ?? -1]; if (!r) { pts -= 0.1; return; } pts += r[1]; e.gesto(r[1] > 0.5 ? POSE.ri : r[1] < 0 ? POSE.discute : POSE.mesa, 3); await fala(p, e, M.txt(r[2], p)); e.gesto(POSE.mesa, 1e9); };
    try {
      g.cut = true; g.fade(1); await pausa(430); const c = o.lug[1], e = this.traz(s, c[0], c[1], c[2]); if (!e) { g.cut = false; g.fade(0); return; } X.senta(mae, 2); X.senta(tio, 3); X.senta(e, 1); X.joga(0); if (irma) { const [px, pz] = [X.m[0] + (X.m[2] ? -0.2 : 1.5), X.m[1] + (X.m[2] ? 1.55 : -0.3)], f = s.livreEm(px, pz); irma.pos.x = C.x + f[0]; irma.pos.z = C.z + f[1]; irma.senta = 0; irma.larga(); irma.yaw = Math.atan2(X.m[0] - f[0], X.m[1] - f[1]); irma.face = false; } X.ve('todos'); await pausa(90); g.cut = false; g.fade(0); await n.espera(1.1);
      await pergunta(T.CERIMONIA.ola); await fala(Pt, tio, T.CERIMONIA.carta, 'eles'); if (!vivo()) return; tio.gesto(POSE.le, 1e9, 'panfleto'); g.audio.ruido?.('o_papel', 0.35); await n.espera(0.7);
      await fala(Pt, tio, `«${M.txt(T.ABRE[ca][1], Pt)}»`); mae.gesto(POSE.ri, 2.6); await fala(Pm, mae, L(T.ABRE[ca][2], Pm)); await fala(Pt, tio, `«${M.txt(T.PROMETE[cb][1], Pt)}»`, 'nos'); await fala(Pt, tio, M.txt(T.PROMETE[cb][2], Pt), 'eles'); if (!vivo()) return; tio.gesto(POSE.mesa, 1e9);
      poe(b => { for (const [k, q] of [[0, '#c8391f'], [1, '#16110e'], [2, '#d9a522'], [3, '#c8391f']]) b.cbox(-0.12, 0.018 + k * 0.03, -0.1, 0.34, 0.028, 0.24, col(q)); }); mae.gesto(POSE.mostra, 5, 'pano'); await fala(Pm, mae, L(T.CERIMONIA.pano, Pm)); if (!vivo()) return; mae.gesto(POSE.mesa, 1e9);
      poe(b => { [['#c4511a', 0.16], ['#2f8f4a', 0.25], ['#c4511a', 0.34]].forEach(([q, x]) => garrafa(b, x, -0.05, 0, q)); }); for (let k = 0; k < 3; k++) g.audio.tone?.(1900 + k * 180, 1850 + k * 170, 0.16, 0.05, 'sine', k * 0.16); await fala(Pt, tio, T.CERIMONIA.gasosa, 'eles'); if (!vivo()) return;
      poe(b => { b.cbox(-0.02, 0.012, 0.13, 0.23, 0.016, 0.12, col('#efe6d0')); }); tio.gesto(POSE.troco, 1e9, 'notas'); for (let k = 0; k < 6; k++) k % 3 || g.audio.ruido?.('o_papel', 0.3, k * 0.25); await pergunta(T.CERIMONIA.conta); if (!vivo()) return; tio.gesto(POSE.mesa, 1e9); g.audio.ui?.(1);
      for (const q of baralha(T.QUESTOES).slice(0, 3)) await pergunta([q.quem, q.t, baralha(q.R.map(r => (r[0] === '{casa}' ? this.morar() : r)))]);
      if (!vivo()) return; await fala(Pt, tio, L(T.CERIMONIA.pergunta, Pt), 'eles'); if (!vivo()) return; X.ve('nos'); e.gesto(POSE.ri, 3); await n.espera(0.7); await fala(a.p, e, L(pts > 1.2 ? T.CERIMONIA.quero : T.CERIMONIA.custou, a.p)); if (!vivo()) return;
      // Dito e aceite: entregam-se as coisas, há palmas, semba e retrato
      n.paga(ENVELOPE, null, true); n.m.amores.saco.pano--; const mo = n.m.lojas.mochila; mo.gasosa -= 3; if (mo.gasosa < 1) delete mo.gasosa; S.carta = null; S.ped = 0; S.humor = 62 + Math.round(pts * 4); a.fase = 4; n.m.amores.sobe(a, 6); g.stats.pedidos = (g.stats.pedidos || 0) + 1; g.save();
      const [x, y, z] = [C.x + X.m[0], ALTO + 1.2, C.z + X.m[1]]; g.audio.voz?.('claque', x, y, z); g.audio.success?.(); for (const q of [mae, tio, irma]) q?.gesto(q === irma ? POSE.festeja : POSE.aplaude, 1e9); som = n.m.musica?.coluna?.({ id: 'pedido', sala: s.id, x, y, z, genero: 'semba', raio: 18, volume: 0.42, corte: 6000 }); X.ve('todos'); X.G.pose = POSE.aplaude; g.hud.banner('Pedido aceite', `${n.nome()} e ${a.p.nome}`, 'bom'); await fala(Pt, tio, L(T.CERIMONIA.fim, Pt)); await fala(Pm, mae, L(T.CERIMONIA.mae, Pm)); if (!vivo()) return;
      for (const q of [mae, tio]) q.gesto(POSE.mesa, 1e9); X.G.pose = POSE.mesa; X.ve('nos'); await n.espera(0.6); n.m.gente.mom.dispara(`${n.nome()} e ${a.p.nome} · O pedido`, 5); await n.espera(1.5); g.save();
      await M.depoisDoPedido(a, e, vivo);
    } finally {
      if (g.cut && !g.dying) { g.cut = false; g.fade(0); } for (const m of coisas) { m.removeFromParent(); m.geometry.dispose(); } if (som) n.daqui(14, () => som.para()); X.fim(); if (n.act?.nome === 'pedido') n.acaba('fim'); if (n.dentro === s) for (const q of [mae, tio]) if (!q.gone) q.gesto(POSE.mesa, 1e9);
    }
  }
  morar() { const id = this.M.casas?.minhas[0]; return id ? [`Já há casa: ${LISTA[id].curto}!`, 1, 'Assim uma mãe dorme descansada.'] : ['Ando à procura de um cubico.', 0.6, 'Procura bem. Quem casa quer casa.']; }

  // ---------- Fazer as pazes ----------
  async paz(F, s) {
    const { g, n, M } = this, a = M.a; let fim = false; if (!a || !n.comeca('paz', () => { fim = true; })) return; try { const [x, z] = s.livreEm(g.player.pos.x - s.O.x + 0.2, g.player.pos.z - s.O.z - 1.5), e = this.traz(s, x, z, 0); if (!e) return; e.face = true; await n.espera(0.8); const R = baralha(T.PAZ.R), v = await M.pergunta(a.p, e, M.l(T.PAZ.ola, a.p), R); if (fim || n.dentro !== s) return; const r = R[v ?? -1]; if (!r) return; e.gesto(POSE.ri, 2.4); await M.fala(a.p, e, M.txt(r[2], a.p)); M.voltaram(r[1]); } finally { if (n.act?.nome === 'paz') n.acaba('fim'); }
  }
}
