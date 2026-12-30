// O teu dia: três tarefas curtas, um cromo de Luanda escondido num bairro e um bairro onde o trabalho rende mais. Muda tudo à meia-noite de Luanda e é
// igual para toda a gente. Não se compra nada e não se perde nada por faltar: o que ficou por fazer vai-se embora com o dia. O painel e os desenhos dos
// cromos só se carregam quando são precisos (js/hoje/). O desafio que dá uma volta na roleta (js/mod/ofensiva.js) é a primeira das três tarefas.
import * as THREE from 'three';
import { clamp, fmtKz } from '../util.js';
import { zona, BAIRROS } from '../mapa.js';
import { gesto } from '../gente/gestos.js';
const { floor, min, max, hypot, abs, sin, PI } = Math, soma = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), bits = n => { let k = 0; for (; n; n &= n - 1) k++; return k; };
// [id, texto, quanto, unidade, valor(g, c, S)] ou, em vez do valor, { ev, se }: conta as vezes que se ouve acontecer. gr: assunto, para não calhar repetido
const B = [
  { id: 'biscate', t: 'Faz um biscate', q: 1, gr: 'obra', i: 'saco', v: (g, c, S) => soma(S.bisc) }, { id: 'boleia', t: 'Dá boleia a alguém', q: 1, i: 'carro', v: (g, c, S) => S.boleias },
  { id: 'bairros', t: 'Passa por 5 bairros diferentes', q: 5, i: 'mapa', zonas: true }, { id: 'taxi', t: 'Leva 2 passageiros de candongueiro', q: 2, i: 'van', v: (g, c, S) => S.taxi },
  { id: 'cao', t: 'Faz festas a 2 cães', q: 2, i: 'cao', v: (g, c, S) => S.caes }, { id: 'nado', t: 'Nada 120 metros', q: 120, un: 'm', i: 'mergulha', v: (g, c) => c.nado },
  { id: 'mota', t: 'Faz 2 serviços de kupapata', q: 2, i: 'mota', v: (g, c, S) => S.kupapata }, { id: 'come', t: 'Come ou bebe 3 coisas da banda', q: 3, gr: 'compra', i: 'mochila', ev: 'comeu' },
  { id: 'lava', t: 'Lava um carro na rua', q: 1, i: 'carro', v: (g, c, S) => S.lavou }, { id: 'favor', t: 'Ajuda alguém que te peça um favor', q: 1, i: 'fala', v: (g, c, S) => S.favores },
  { id: 'dorme', t: 'Dorme uma noite numa cama', q: 1, i: 'dorme', ev: 'dormiu', se: a => a !== 'rua' },
], D = [
  { id: 'podio', t: 'Acaba uma corrida nos três primeiros', q: 1, i: 'joga', ev: 'corridaDeRua', se: (T, m, p) => p >= 1 && p <= 3 }, { id: 'tres', t: 'Faz 3 biscates, boleias ou serviços de mota', q: 3, i: 'saco', v: (g, c, S) => soma(S.bisc) + (S.boleias | 0) + (S.kupapata | 0) },
  { id: 'mussulo', t: 'Dá um pulo ao Mussulo', q: 1, i: 'sol', em: 'mussulo' }, { id: 'longe', t: 'Conduz 12 quilómetros', q: 12000, un: 'm', gr: 'roda', i: 'carro', v: (g, c) => c.roda },
  { id: 'turno', t: 'Faz um turno num emprego', q: 1, i: 'saco', ev: 'turno' }, { id: 'missao', t: 'Acaba uma missão', q: 1, gr: 'obra', i: 'alvo', v: g => (g.missions?.done | 0) + Object.keys(g.n.m.missoes?.feitas || {}).length },
  { id: 'lua', t: 'Vai ver o Miradouro da Lua', q: 1, i: 'sol', em: 'lua' }, { id: 'taxi5', t: 'Leva 5 passageiros de candongueiro', q: 5, i: 'van', gr: 'taxi', v: (g, c, S) => S.taxi },
], ASSUNTO = { obra: 'obra', compra: 'compra', roda: 'roda' }, FESTA = ['rangel', 'sambizanga', 'mutamba', 'maianga', 'cazenga', 'saopaulo', 'samba', 'marcal', 'ilha', 'prenda', 'hoji', 'viana', 'talatona', 'kilamba', 'golf', 'palanca'];
export const PAGA = [0, 1500, 3500], CHEIO = 2500, SEMANA = 5, PAGASEM = 12000, CROMO = 1000, REPETIDO = 500, ALBUM = 25000, MAIS = 1.5;

export default class Hoje {
  constructor(g) {
    this.g = g; this.t = 0; this.zera(); const n = g.n; for (const T of [...B, ...D]) if (T.ev) n.ouve(T.ev, (...a) => { if (this.dentro && (!T.se || T.se(...a))) for (const k of [1, 2]) if (this.tarefa(k) === T) this.e[k]++; });
    n.app({ id: 'hoje', nome: 'O teu dia', ordem: 2.4, icone: folhinha, directo: () => { n.m.telemovel?.fecha(); this.abre(); } });
    n.ouve('comeca', () => { this.largaCromo(); this.ve(); this.dentro = true; this.t = 12; this.dito = this.d && this.c ? 1 : 0; });
    this.onde = { x: 1e6, z: 1e6 }; n.lugar({ id: 'cromo', pos: this.onde, r: 1.6, texto: 'Apanhar o cromo', quando: () => !!this.K && !this.K.vai, faz: () => this.apanhaCromo() });
  }
  // d: o dia; b: por onde iam as contas quando o dia começou; e: vezes que já aconteceu; f: tarefas feitas; z: bairros por onde se passou hoje; h: dias em
  // cheio (um por bit, o 0 é hoje); w: última semana paga; al: cromos do álbum (um por bit); c: cromo de hoje apanhado; av: já se avisou do bairro do dia
  zera() { this.d = this.h = this.w = this.al = this.c = this.av = 0; this.b = [0, 0, 0]; this.e = [0, 0, 0]; this.f = [0, 0, 0]; this.z = []; this.dentro = false; this.dito = 0; }
  guarda() { return this.d ? { d: this.d, b: this.b.map(Math.round), e: this.e, f: this.f, z: this.z, h: this.h, w: this.w, a: this.al, c: this.c, v: this.av } : undefined; }
  carrega(o) {
    this.zera(); if (!o || !(o.d > 0)) return; const i = (v, a, b) => (Number.isFinite(v) ? clamp(floor(v), a, b) : a), L = (v, b) => [0, 1, 2].map(k => i(v?.[k], 0, b)); this.d = i(o.d, 0, 1e6); this.b = L(o.b, 1e9); this.e = L(o.e, 999); this.f = L(o.f, 1); this.h = i(o.h, 0, 2 ** 28 - 1); this.w = i(o.w, 0, 1e6); this.al = i(o.a, 0, 2 ** 30 - 1); this.c = i(o.c, 0, 1); this.av = i(o.v, 0, 1);
    this.z = Array.isArray(o.z) ? o.z.filter(k => typeof k === 'string' && BAIRROS[k]).slice(0, 40) : [];
  }

  // ---------- O dia ----------
  get O() { return this.g.n.m.ofensiva; }
  get hoje() { return this.O?.hoje ?? floor(((this.g.comum?.agora ?? Date.now()) + 36e5) / 864e5); }
  ve() {
    const h = this.hoje; if (h <= this.d) { if (this.d > h + 1) this.d = h; return false; } const f = this.d ? h - this.d : 28; this.h = f > 27 ? 0 : this.h * 2 ** f % 2 ** 28; this.d = h; this.e = [0, 0, 0]; this.f = [0, 0, 0]; this.z = []; this.c = this.av = 0; for (const k of [1, 2]) this.b[k] = this.valorDe(this.tarefa(k)); this.largaCromo(); this.dito = 0; return true;
  }
  // A tarefa k do dia d. A de meio e a puxada nunca tratam do mesmo assunto do desafio da roleta
  tarefa(k, d = this.d) {
    if (!k) return d === this.d ? this.O?.desafio : null; const ja = [ASSUNTO[this.O?.desafioDe?.(d)?.id]], L = k === 1 ? B : D; if (k === 2) { const m = this.tarefa(1, d); ja.push(m?.gr || m?.id); } for (let i = 0; i < L.length; i++) { const T = L[(d * (k === 1 ? 7 : 3) + i) % L.length]; if (!ja.includes(T.gr || T.id)) return T; } return L[0];
  }
  valorDe(T) { const g = this.g, c = g.n.m.perfil?.c; if (!T?.v || !c) return 0; try { return +T.v(g, c, g.stats || {}) || 0; } catch { return 0; } }
  // Quanto já se fez da tarefa k
  feito(k) { const T = this.tarefa(k); if (!k) return this.O?.feito || 0; if (!T) return 0; if (this.f[k]) return T.q; return clamp(T.ev ? this.e[k] : T.zonas ? this.z.length : T.em ? (this.z.includes(T.em) ? 1 : 0) : this.valorDe(T) - this.b[k], 0, T.q); }
  pronta(k) { return k ? !!this.f[k] : !!this.O?.f; }
  get feitas() { return [0, 1, 2].filter(k => this.pronta(k)).length; }
  // Dias em cheio desta semana, de segunda a domingo
  get semana() { return floor((this.d + 3) / 7); }
  get tem() { return bits(this.al); }
  get cheios() { return bits(this.h & (2 ** ((this.d + 3) % 7 + 1) - 1)); }
  cumpre(k) {
    const g = this.g, n = g.n; this.f[k] = 1; n.recebe(PAGA[k], null, true); const f = 3 - this.feitas; g.avisos?.poe({ k: 'feito', t: `Tarefa do dia feita · +${fmtKz(PAGA[k])}`, txt: f ? `Falta${f > 1 ? 'm ' + f : ' 1'} para o dia em cheio` : '', som: () => g.audio.success?.(), toca: () => this.abre() }); g.save?.();
  }
  // As três feitas: o dia conta para a semana, e cinco dias em cheio dão a prenda da semana
  encheu() {
    const g = this.g, n = g.n; this.h |= 1; n.recebe(CHEIO, null, true); let t = `Dia em cheio · +${fmtKz(CHEIO)}`, txt = `${this.cheios} de ${SEMANA} dias em cheio esta semana`; if (this.cheios >= SEMANA && this.w !== this.semana) { this.w = this.semana; n.recebe(PAGASEM, null, true); t = `Semana em cheio · +${fmtKz(CHEIO + PAGASEM)}`; txt = 'Cinco dias em cheio. É muita bumba!'; } g.avisos?.poe({ k: 'feito', t, txt, som: () => g.audio.success?.(), toca: () => this.abre() }); g.save?.();
  }
  // ---------- O bairro do dia ----------
  get bairro() { return FESTA[(this.d * 5) % FESTA.length]; }
  get vezes() { return this.dentro && this.zn === this.bairro ? MAIS : 1; }

  // ---------- O cromo do dia ----------
  // Está a uns passos do sítio que a pista diz. No mapa vê-se só a roda onde procurar; ao pé, brilha e ouve-se
  numero(d = this.d) { return (d * 7) % 30; }
  async cromos() { return this.C ||= await import('../hoje/cromos.js'); }
  async poeCromo() {
    if (this.pondo || this.K || this.c) return; this.pondo = true; try { const M = await this.cromos(), i = this.numero(), c = M.CROMOS[i], q = M.lugarDe(c); if (this.c || !this.dentro || this.K) return; const g = this.g, a = this.d * 2.4, cx = q.x + sin(a) * 26, cz = q.z + sin(a + PI / 2) * 26, s = g.city.acha(cx, cz, 1.1, 46) || g.city.acha(q.x, q.z, 1, 80); if (!s) return; const x = s.x ?? s[0], z = s.z ?? s[1], R = 48, b = this.d * 1.7; this.K = { i, x, z, y: g.city.ground(x, z), mx: x + sin(b) * R * 0.55, mz: z + sin(b + PI / 2) * R * 0.55 }; this.onde.x = x; this.onde.z = z; g.n.marca('cromo', { x: this.K.mx, z: this.K.mz, raio: R, cor: '#ffc93c', letra: 'Á', simb: 'cromo', nome: 'Cromo do dia: procura nesta zona', longe: 700 }); } catch { /* sem rede: tenta-se mais tarde */ } finally { this.pondo = false; }
  }
  largaCromo() { const K = this.K; this.K = null; if (this.onde) this.onde.x = 1e6; this.g.n.marca('cromo'); if (K?.m) { K.m.parent?.remove(K.m); K.m.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); } }
  fazCromo(K) {
    const g = this.g, m = K.m = new THREE.Group(), face = verso => { const c = document.createElement('canvas'); c.width = 140; c.height = 190; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const I = new Image(); I.onload = () => { c.getContext('2d').drawImage(I, 0, 0, 140, 190); t.needsUpdate = true; }; I.src = 'data:image/svg+xml,' + encodeURIComponent(this.C.desenho(K.i, verso)); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.543), new THREE.MeshBasicMaterial({ map: t, color: '#e8e0d0' })); if (verso) f.rotation.y = PI; f.position.z = verso ? -0.004 : 0.004; return f; };
    const c = K.c = new THREE.Group(); c.add(face(false), face(true)); c.position.y = 1.05; const l = K.l = g.missions.makeMarker('#ffc93c'); l.visible = true; l.scale.set(0.42, 0.62, 0.42); m.add(c, l); m.position.set(K.x, K.y, K.z); g.scene.add(m);
  }
  mexeCromo(K, dt) {
    const g = this.g, P = g.focus, d = hypot(P.x - K.x, P.z - K.z); if (d < 75 && !K.m && !g.n.dentro) { this.fazCromo(K); this.painel().catch(() => {}); } if (!K.m) return; K.m.visible = d < 90 && !g.n.dentro; K.c.rotation.y += dt * 1.5; if (!K.vai) K.c.position.y = 1.05 + sin(g.time * 2.2) * 0.06;
    /* quente, frio: quanto mais perto, mais se ouve e mais depressa */ if (d < 38 && !g.player.car && !K.vai && (K.t = (K.t || 0) - dt) < 0) { const k = 1 - d / 38; K.t = 2.6 - 1.7 * k; g.audio.nota?.('ks', 76 + floor(k * 3) * 5, 0.06 + 0.2 * k); }
  }
  // A mão vai mesmo buscá-lo; depois vê-se o cromo em grande
  apanhaCromo() {
    const g = this.g, K = this.K, J = g.player; if (!K || K.vai) return; K.vai = true; const alvo = new THREE.Vector3(K.x, K.y + 1.05, K.z); const fim = ok => { if (!ok || this.K !== K) { K.vai = false; return; } this.guardaCromo(K); }; if (this.F?.apanha(this, K, fim)) return; J.yaw = Math.atan2(K.x - J.pos.x, K.z - J.pos.z); if (!gesto(g, 'mexe', { alvo, seg: 0.9, fim })) fim(true); else g.audio.ruido?.('o_papel', 0.5);
  }
  guardaCromo(K) {
    const g = this.g, n = g.n, b = 2 ** K.i, novo = !(this.al & b); this.al |= b; this.c = 1; this.largaCromo(); const todos = bits(this.al) === 30 && novo; n.recebe((novo ? CROMO : REPETIDO) + (todos ? ALBUM : 0), null, true); g.audio.success?.(); g.save?.(); this.mostra({ i: K.i, novo, todos });
  }

  // ---------- Painel ----------
  async painel() { return this.F ||= await import('../hoje/painel.js'); }
  async abre() { if (this.vem || this.g.state !== 'play') return; this.vem = true; try { await this.cromos(); (await this.painel()).dia(this); } catch { this.g.hud.toast('Sem rede. Tenta outra vez.', 'alerta'); } finally { this.vem = false; } }
  async mostra(o) { try { await this.cromos(); (await this.painel()).cromo(this, o); } catch { this.g.hud.toast(o.novo ? 'Cromo novo no álbum' : 'Cromo repetido', 'bom'); } }
  // Uma linha em «O que fazer»
  quadro(c) { const F = this.g.n.m.telemovel, k = this.feitas; if (F && this.d) c.append(F.linha({ t: 'O teu dia', d: k > 2 ? (this.c ? 'Dia em cheio. Amanhã há mais' : 'Falta o cromo de hoje') : 'Três tarefas curtas e um cromo escondido', v: `${k} de 3`, classe: 'curto' + (k > 2 ? ' feito' : '') }, () => { F.fecha(); this.abre(); })); }

  update(dt) {
    const g = this.g, n = g.n; if (!this.dentro) return; if (this.K) this.mexeCromo(this.K, dt); if ((this.t -= dt) > 0) return; this.t = 1; this.ve(); const P = g.focus, q = n.dentro ? null : zona(P.x, P.z)?.id; if (q) { this.zn = q; if (!this.z.includes(q) && this.z.length < 40) this.z.push(q); }
    if (!this.c && !this.K && !g.missions.run && (this.kt = (this.kt || 0) - 1) < 0) { this.kt = 20; this.poeCromo(); }
    if (g.cut || g.missions.run || n.act || g.police.level) return; for (const k of [1, 2]) if (!this.f[k] && this.feito(k) >= this.tarefa(k).q) { this.cumpre(k); return; } if (!(this.h & 1) && this.feitas === 3) { this.encheu(); return; }
    if (!this.av && q === this.bairro && g.missions.done > 0) { this.av = 1; g.avisos?.poe({ k: 'bom', t: `${BAIRROS[q][0]} é o bairro do dia`, txt: 'Hoje o trabalho aqui rende mais metade' }); }
  }
}
// O desenho no telemóvel: a folhinha do calendário com um sol
const folhinha = (C, t) => { C.fillStyle = '#17566f'; C.fillRect(0, 0, t, t); C.fillStyle = '#fff6e2'; C.beginPath(); C.roundRect(t * 0.18, t * 0.2, t * 0.64, t * 0.62, t * 0.07); C.fill(); C.fillStyle = '#c8321f'; C.beginPath(); C.roundRect(t * 0.18, t * 0.2, t * 0.64, t * 0.17, [t * 0.07, t * 0.07, 0, 0]); C.fill(); C.strokeStyle = '#fff6e2'; C.lineWidth = t * 0.05; C.lineCap = 'round'; for (const x of [0.34, 0.66]) { C.beginPath(); C.moveTo(t * x, t * 0.14); C.lineTo(t * x, t * 0.25); C.stroke(); } C.fillStyle = '#f0b429'; C.beginPath(); C.arc(t * 0.5, t * 0.68, t * 0.13, PI, 0); C.fill(); C.strokeStyle = '#f0b429'; C.lineWidth = t * 0.032; for (let i = 0; i < 5; i++) { const a = PI + (i + 0.5) * PI / 5; C.beginPath(); C.moveTo(t * (0.5 + Math.cos(a) * 0.17), t * (0.68 + sin(a) * 0.17)); C.lineTo(t * (0.5 + Math.cos(a) * 0.23), t * (0.68 + sin(a) * 0.23)); C.stroke(); } C.strokeStyle = '#c8321f'; C.beginPath(); C.moveTo(t * 0.3, t * 0.7); C.lineTo(t * 0.7, t * 0.7); C.stroke(); };
