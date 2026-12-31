// Ponte pela internet, para o jogo aberto num sítio público: cidades abertas a toda a gente, salas partilhadas e salas por código, com a função api/rede.js desse sítio.
// Só segue o que mudou desde a última mensagem. O servidor fecha cada ligação ao fim de uns minutos: antes disso abre-se
// outra e troca-se, e ninguém dá por nada. Uma página esquecida descansa, para não gastar o sítio à toa. E quem anda na rua sem mais
// ninguém não precisa da ligação: larga-a e fica à escuta, perguntando de vez em quando se chegou alguém.
// O sítio corre em várias máquinas e só se vê quem está na mesma: cada sala mora numa, e quem cair noutra vai lá ter (servidor: online/api/rede.js).
import { aparelho } from './pulso.js';
import { CARRO, abre, aperta, mede } from './pacote.js';
import { TEL } from './versao.js';
const ALFA = 'BCDFGHJKLMNPQRSTVWXYZ23456789', CHAVES = ['n', 'l', 'r', 'v', 'q', 'p', 's', 'a', 'c', 'b', 'm', 'f', 'k', 'w'], FIXAS = CHAVES.filter(k => !['p', 's', 'a'].includes(k)), agora = () => performance.now();
const sorte = (n, L) => { let s = ''; while (s.length < n) for (const v of crypto.getRandomValues(new Uint8Array(n * 2))) if (s.length < n && v < 256 - 256 % L.length) s += L[v % L.length]; return s; };
// Sem vogais nem algarismos que se confundam com letras: ninguém tira de lá uma palavra, e lê-se bem ao telefone
// Tudo o que começa por LND é da rua: entra quem quiser, e lá dentro há gente que não se conhece. As cidades de toda a gente têm quarenta códigos
// certos (os mesmos de online/api/_vivo.js), da «Luanda 1» para a frente; as salas partilhadas, que cada um abre, saem à sorte. Um código privado nunca começa assim
const CIDADE = /^LNDZ([ZYXWV])([2-9])$/; export const nomeCidade = k => { const m = CIDADE.exec(k); return m ? `Luanda ${'ZYXWV'.indexOf(m[1]) * 8 + +m[2] - 1}` : ''; };
export const eAberta = v => /^LND/.test(v), eCidade = v => CIDADE.test(v);
export const novoCodigo = () => { const c = sorte(6, ALFA); return eAberta(c) ? novoCodigo() : c; };
export const novaPartilhada = () => { const c = 'LND' + sorte(3, ALFA); return eCidade(c) ? novaPartilhada() : c; };
// O link leva também a senha de quem convida. Quem o abre prova que a tem sem a dizer a ninguém: manda um resumo que só serve para si
const limpaCom = v => { const c = [...String(v || '').toUpperCase()].filter(c => ALFA.includes(c)).join(''); return c.length === 10 ? c : ''; };
export const prova = async (com, id) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(com + ':' + id)); return [...new Uint8Array(b)].slice(0, 9).map(x => x.toString(16).padStart(2, '0')).join(''); };
export const limpaCodigo = v => [...String(v || '').toUpperCase().replace(/[1I]/g, 'L')].filter(c => ALFA.includes(c)).join('').slice(0, 6), codigoBom = v => typeof v === 'string' && v.length === 6 && limpaCodigo(v) === v;
// Copiar um texto: pela área de transferência ou, se o navegador não deixar, à maneira antiga, com o texto escolhido num canto fora do ecrã
export const copiaTexto = async t => {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* segue à maneira antiga */ }
  try { const e = document.createElement('span'), r = document.createRange(), s = getSelection(); e.textContent = t; e.style.cssText = 'position:fixed;left:-9999px;top:0;white-space:pre;-webkit-user-select:text;user-select:text'; document.body.append(e); r.selectNodeContents(e); s.removeAllRanges(); s.addRange(r); const ok = document.execCommand('copy'); s.removeAllRanges(); e.remove(); return ok; } catch { return false; }
};
// Junta ao que já se sabia de alguém só o que mudou; nulo quer dizer que deixou de haver. O x (módulos) junta-se chave a chave
const junta = (e, d) => { for (const k in d) if (k === 'x' && d.x) { const x = { ...e.x }; for (const i in d.x) if (d.x[i] === null) delete x[i]; else x[i] = d.x[i]; e.x = x; } else if (d[k] === null) delete e[k]; else e[k] = d[k]; return e; };

export class Nuvem {
  // casa: a morada do sítio, quando o jogo corre fora dele (a cópia do computador também entra na cidade de toda a gente)
  constructor(r, url, casa) {
    this.r = r; this.nuvem = true; this.casa = casa || location.origin; this.url = new URL(url, location.href); this.url.protocol = this.url.protocol === 'https:' ? 'wss:' : 'ws:'; this.eu = sorte(20, 'abcdefghijklmnopqrstuvwxyz0123456789'); this.cru = new Map(); this.foi = new Map(); this.w = this.nova = this.alvo = null; this.mais = []; this.falhas = this.erros = this.tenta = this.caiu = 0; this.max = 8; this.lista = null; this.cabe = 24;
    const o = r.g.opt.rede || {}, q = new URLSearchParams(location.search), c = limpaCodigo(q.get('sala')); this.com = limpaCom(o.com) || sorte(10, ALFA); this.quem = limpaCom(q.get('com')); if (this.quem === this.com) this.quem = ''; this.salas = []; this.minha = codigoBom(o.sala) && !eAberta(o.sala) ? o.sala : novoCodigo(); this.sala = codigoBom(c) ? c : this.minha; this.convite = this.sala !== this.minha; this.convidada = eAberta(c) ? c : null;
    setInterval(() => this.vigia(), 1000); document.addEventListener('visibilitychange', () => { this.escondido = document.hidden ? agora() : 0; if (!document.hidden) this.vigia(); });
  }
  get aberta() { return eAberta(this.sala); }
  get cidade() { return eCidade(this.sala); }
  get morada() { return `${this.casa}/?sala=${this.sala}&com=${this.com}`; }
  get folga() { return 25; } // atraso a mais com que se mostram os amigos: a internet treme mais do que o Wi-Fi de casa
  // A sala e a senha do link vêm com a conta: são as mesmas em todos os aparelhos de quem joga
  assume({ sala, com }) { if (codigoBom(sala) && !eAberta(sala)) { if (this.sala === this.minha) this.sala = sala; this.minha = sala; } this.com = limpaCom(com) || this.com; }
  // Convite: copia-se, ou manda-se pela folha de partilha do telemóvel
  copia() { return copiaTexto(this.morada); }
  async parte() { if (!navigator.share) return false; try { await navigator.share({ title: 'Dikumby', text: 'Vem ter comigo a Luanda, no Dikumby. É só abrir o link e jogar', url: this.morada }); return true; } catch (e) { return e?.name === 'AbortError'; } }
  // Quanta gente há em cada cidade aberta: [[código, pessoas]…]. Vai-se para a que tem mais, desde que ainda caibam uns quantos.
  // Vêm também as salas partilhadas que a malta abriu: [[código, pessoas, quem abriu]…]
  async cidades(mais) {
    let j = null; try { const u = new URL(this.url); u.protocol = u.protocol === 'wss:' ? 'https:' : 'http:'; u.search = '?abertas=1'; for (const k in mais) u.searchParams.set(k, mais[k]); const t0 = performance.now(); j = await (await fetch(u, { cache: 'no-store' })).json(); this.r.g.comum?.ouve(j, performance.now() - t0); this.cabe = j.cabe || 24; this.man = j.man || null; this.contas = !!j.contas; if (Array.isArray(j.abertas)) this.lista = j.abertas.filter(a => Array.isArray(a) && eCidade(a[0]) && a[1] >= 0); this.salas = (Array.isArray(j.salas) ? j.salas : []).filter(a => Array.isArray(a) && codigoBom(a[0]) && eAberta(a[0]) && !eCidade(a[0]) && a[1] > 0).map(a => [a[0], a[1], typeof a[2] === 'string' ? a[2].slice(0, 14) : '']); this.semRede = false; } catch { /* sem resposta fica o que se sabia */ this.semRede = true; }
    return mais ? j : this.lista || [];
  }
  get naRua() { return this.lista ? this.lista.reduce((s, a) => s + a[1], 0) + this.salas.reduce((s, a) => s + a[1], 0) : null; }
  async escolhe(menos) { await this.cidades(); return this.melhor(menos); }
  melhor(menos) { const L = (this.lista || []).filter(a => a[0] !== menos), c = L.filter(a => a[1] && a[1] <= this.cabe - 2).sort((a, b) => b[1] - a[1])[0] || L.find(a => !a[1]) || L[0]; return c ? c[0] : 'LNDZZ2'; }
  liga() { this.quer = true; this.escuta = false; this.so = 0; this.alvo = null; this.falhas = this.erros = this.tenta = this.caiu = 0; this.mexeu = agora(); this.abre(); }

  // ---- Ligações ----
  abre() {
    if (this.nova) return; const u = new URL(this.url); u.searchParams.set('sala', this.sala); u.searchParams.set('eu', this.eu); u.searchParams.set('ap', aparelho()); u.searchParams.set('d', TEL ? 't' : 'p'); u.searchParams.set('v', '2'); u.searchParams.set('r', '1'); const B = this.r.blq.map(b => b.k).join(''); if (B) u.searchParams.set('bl', B); let w; try { w = new WebSocket(u); w.binaryType = 'arraybuffer'; } catch { this.tenta = agora() + 5000; return; } this.nova = w; w.t = agora();
    w.onmessage = m => { if (typeof m.data !== 'string') { w.t = agora(); if (w === this.w || this.mais.includes(w)) this.move(w, new Uint8Array(m.data)); return; } let o; try { o = JSON.parse(m.data); } catch { return; } w.t = agora(); if (o.t === 'ola') { this.r.g.comum?.ouve(o); this.aceita(w, o); } else if (o.t === 'vivo') this.r.g.comum?.ouve(o); else if (w === this.w || this.mais.includes(w)) this.ouve(o, w); }; w.onclose = e => this.fechou(w, e.code, e.reason);
  }
  fecha(w, adeus) { if (!w) return; w.onclose = w.onmessage = null; try { if (adeus && w.readyState === 1) w.send('{"adeus":1}'); w.close(1000); } catch { /* já estava */ } }
  // Quem nos mostra uma pessoa: a ligação principal ou, se lá não estiver, uma das que se guardaram
  ve(i) { return this.w?.gente.has(i) ? this.w : this.mais.find(w => w.gente.has(i)); }
  // A ligação nova respondeu. Se não caiu na máquina onde mora a sala, tenta-se outra vez; ao fim de algumas tentativas a sala
  // muda-se para onde se caiu, e o servidor manda os outros vir cá ter. Pelo meio ninguém desaparece: enquanto houver amigos que
  // só se vêem numa ligação antiga, ela fica aberta ao lado da nova
  aceita(w, o) {
    if (w !== this.nova) return; this.nova = null; const T = agora(), v = this.w, G = o.todos || [], viva = v?.readyState === 1, igual = viva && v.casa === o.casa ? v : this.mais.find(m => m.casa === o.casa); let fica = true; w.casa = o.casa; w.fim = T + (o.vida || 280) * 1000; w.gente = new Set(G.map(a => a.id)); w.ult = {}; w.bin = o.b === 2; w.rua = o.r === 1; w.vagas = []; for (const a of G) w.vagas[a.s] = a.id; this.falhas = 0; this.max = o.max || 8; this.r.eu = o.id;
    if (viva && o.casa !== (this.alvo || v.casa)) { const resta = v.fim - T, n = ++this.erros; fica = !(resta > 5000 && (this.alvo ? n < (this.la > v.gente.size + 1 ? 8 + Math.min(12, this.la) : 4) : v.gente.size && resta > 14000)); if (fica) w.send('{"mora":1}'); }
    if (igual) { this.fecha(igual); if (igual !== v) this.mais = this.mais.filter(m => m !== igual); } // o servidor já trocou uma pela outra
    if (fica || igual === v) { if (viva && igual !== v) this.mais.unshift(v); this.w = w; } else if (G.some(a => !this.ve(a.id))) this.mais.push(w); else this.fecha(w, true);
    if (fica) { this.alvo = null; this.erros = 0; } else { const d = this.alvo ? 200 + Math.random() * 500 : 2200; this.tenta = T + d; setTimeout(() => this.vigia(), d + 20); }
    for (const a of G) if (this.ve(a.id) === w) this.poe(a.id, a.e); this.arruma(); if (this.caiu || !v) { this.caiu = 0; this.avisado = false; this.r.estado('ligado'); }
  }
  poe(i, e) { if (!e) return; const c = junta({}, e); this.carro(c, e); this.cru.set(i, c); if (c.p) this.r.recebe(i, c); }
  // O tipo, a cor e o nome do carro vêm por texto (c0), e o andamento dele vem com o movimento (cd)
  carro(c, d) { if (!('c' in d)) return; const f = Array.isArray(d.c) ? d.c : null; c.c0 = f && f.slice(0, 3); if (f?.length > 15) c.cd = f.slice(3); c.c = c.c0 && c.cd ? [...c.c0, ...c.cd] : null; }
  // O movimento de toda a gente que está à volta, numa só mensagem: de cada um, o lugar que tem na sala e os bytes (js/pacote.js)
  move(w, d) {
    if (d[0] === 3) { const i = w.vagas?.[d[1]]; if (i && this.ve(i) === w) this.r.g.juntos?.chega(i, d); return; } if (d[0] !== 2) return; for (let o = 1, n = 0; o < d.length; o += n + 1) { n = mede(d, o + 1); if (!n) return; const i = w.vagas?.[d[o]], c = i && this.ve(i) === w && this.cru.get(i); if (!c) continue; const m = abre(d, o + 1); if (m.c && !c.c0) continue; c.t = m.t; c.p = m.p; c.s = m.s; c.a = m.a; c.cd = m.c; c.c = m.c && [...c.c0, ...m.c]; this.r.recebe(i, c); }
  }
  ouve(o, w) {
    if (o.t === 'e') { w.gente.add(o.id); if (o.s !== undefined) w.vagas[o.s] = o.id; if (this.ve(o.id) !== w) return; const e = junta(this.cru.get(o.id) || {}, o.e); this.carro(e, o.e); this.cru.set(o.id, e); if (e.p) this.r.recebe(o.id, e); }
    else if (o.t === 'rua') { if (this.ve(o.id) === w) this.r.g.juntos?.ouve(o.id, o.r); }
    else if (o.t === 'todos') { for (const a of o.todos) { w.gente.add(a.id); if (a.s !== undefined) w.vagas[a.s] = a.id; if (this.ve(a.id) === w) this.poe(a.id, a.e); } }
    else if (o.t === 'fora') { w.gente.delete(o.id); this.arruma(); }
    else if (o.t === 'recado' || o.t === 'prenda') this.r.daCasa(o); else if (o.t === 'mudo') this.r.calado(Number(o.ate) || 0); else if (o.t === 'bloq') this.r.selado(o.id, o.k);
    else if (o.t === 'muda' && w === this.w) { const a = o.casa === w.casa ? null : o.casa; this.la = o.n || 0; if (a !== this.alvo) { this.alvo = a; this.erros = 0; if (a) { this.tenta = 0; setTimeout(() => this.vigia(), 40 + Math.random() * 300); } } }
  }
  // Larga as ligações que já não mostram ninguém que não se veja noutra. Quem não está em nenhuma sai do jogo, com dois segundos de espera: pode só estar a mudar
  arruma() { for (const m of [...this.mais].reverse()) if (m.readyState > 1 || this.mais.length > 3 || [...m.gente].every(i => this.ve(i) !== m)) { this.mais = this.mais.filter(x => x !== m); this.fecha(m, true); } for (const i of [...this.cru.keys()]) if (this.ve(i)) this.foi.delete(i); else if (!this.foi.has(i)) { this.foi.set(i, agora()); setTimeout(() => this.arruma(), 2600); } else if (agora() - this.foi.get(i) > 2500) this.tira(i); }
  tira(i) { this.cru.delete(i); this.foi.delete(i); this.r.sai(i); }
  // Uma queixa sobre alguém da mesma cidade, para quem gere o jogo ver. m é a posição do motivo na lista (js/mod/papo.js)
  denuncia(id, m, l) { return this.pede({ den: { id, m, ...(l && { l: 1 }) } }, id); }
  // Bloquear: a máquina deixa de mostrar um ao outro e devolve o selo desse par, que o jogo guarda (js/rede.js)
  bloqueia(id) { return this.pede({ bl: { id } }, id); }
  desbloqueia(k) { for (const w of [this.w, ...this.mais]) if (w?.readyState === 1) w.send(JSON.stringify({ ds: k })); }
  pede(o, id) { const w = this.ve(id) || this.w; if (w?.readyState !== 1) return false; w.send(JSON.stringify(o)); return true; }
  fechou(w, code, porque) {
    if (this.mais.includes(w)) { this.arruma(); return; } if (w === this.nova) { this.nova = null; if (this.w && !(code === 4003 && this.alvo)) { this.tenta = agora() + 3000; return; } } else if (w === this.w) { this.w = this.alvo = null; this.erros = 0; } else return; if (!this.quer) return;
    if (code === 4003 && this.aberta && (this.salta = (this.salta || 0) + 1) < 4) { this.larga(); this.limpa(); this.escolhe(this.sala).then(k => { this.sala = k; this.liga(); }); return; } if (code > 4005 && code < 4009) { this.ate = +(/^ate:(\d+)$/.exec(porque || '')?.[1] || 0); this.larga(); this.limpa(); this.r.estado({ 4006: 'fechada', 4007: 'barrado', 4008: 'manutencao' }[code]); return; } if (code === 4000 || code === 4003) { this.larga(); this.limpa(); this.r.estado(code === 4003 ? 'cheia' : 'recusado'); return; } if (code === 4004) { this.descansa('parado'); return; }
    this.falhas++; this.caiu ||= agora(); this.tenta = agora() + Math.min(12000, 400 * 1.8 ** this.falhas) * (0.7 + Math.random() * 0.6);
  }
  // De segundo a segundo: troca a ligação antes do fim, volta a tentar se caiu, e descansa se ninguém está a jogar
  vigia() {
    const T = agora(), p = this.r.g.focus, m = !this.onde || Math.hypot(p.x - this.onde[0], p.z - this.onde[1]) > 0.7; if (m) { this.onde = [p.x, p.z]; this.mexeu = T; }
    if (this.escuta) { if (this.escondido && T - this.escondido > 120000) return this.descansa('longe'); if (T - this.mexeu > 600000) return this.descansa('parado'); if (T > this.tE) { const s = T - this.so; this.tE = T + (s < 180000 ? 6000 : s < 900000 ? 10000 : 15000); /* ao princípio pergunta-se mais: é quando os amigos estão a chegar */ this.pergunta(); } return; }
    if (this.dorme) { if (!document.hidden && (this.dorme !== 'parado' || m)) { this.dorme = null; this.liga(); } return; } if (!this.quer) return;
    if (this.escondido && T - this.escondido > 120000) return this.descansa('longe'); if (T - this.mexeu > 600000) return this.descansa('parado');
    const n = this.nova, w = this.w; if (n && T - n.t > 12000) { n.onclose = null; try { n.close(); } catch { /* nunca chegou a abrir */ } this.fechou(n, 0); return; } if (w && T - w.t > 55000) { this.fecha(w); this.fechou(w, 0); this.tenta = 0; } // calada há muito: morreu sem avisar
    if (this.caiu && T - this.caiu > 6000 && !this.avisado) { this.avisado = true; this.limpa(); this.r.estado('caiu'); } if (this.w && !this.nova && !this.alvo && !this.cru.size && !this.mais.length) { this.so ||= T; if (T - this.so > 45000) { this.larga(); this.escuta = true; this.desde = T; this.tE = 0; return; } } else this.so = 0;
    if (this.nova || T < this.tenta) return; if (!this.w || this.alvo || this.w.fim - T < 45000) this.abre();
  }
  // À escuta: conta como gente na rua, recebe os recados de quem gere o jogo, e volta a ligar-se assim que houver companhia
  async pergunta() {
    const g = this.r.g, F = g.focus, k = this.sala, j = await this.cidades({ so: k, eu: this.eu, ap: aparelho(), d: TEL ? 't' : 'p', n: this.r.nome || '', p: Math.round(F.x) + ',' + Math.round(F.z) }), s = j?.so; if (!this.escuta || this.sala !== k || !s) return; if (s.fora) { this.sozinhoFim(s.fora, s.ate); return; }
    for (const o of s.ordens || []) this.r.daCasa(o); if (s.n > 0 && agora() - this.desde > 7000) this.liga(); /* logo ao princípio a conta ainda pode ser a de mim próprio */
  }
  sozinhoFim(code, ate) { this.ate = +ate || 0; this.larga(); this.escuta = false; this.limpa(); this.r.estado({ 4006: 'fechada', 4007: 'barrado', 4008: 'manutencao' }[code] || 'fechada'); }
  descansa(porque) { this.escuta = false; this.larga(); this.dorme = porque; this.limpa(); this.r.estado('dorme'); }
  limpa() { this.cru.clear(); this.foi.clear(); this.r.todosFora(); }
  larga() { this.quer = false; this.fecha(this.nova); for (const w of [this.w, ...this.mais]) this.fecha(w, true); this.nova = this.w = this.alvo = null; this.mais = []; }
  desliga() { this.larga(); this.dorme = null; this.escuta = false; }

  // ---- Envio ----
  // De quanto em quanto tempo se manda: sem ninguém, quase nada; com amigos à vista, dez vezes por segundo; ao pé uns dos outros, vinte
  passo() { if (!this.cru.size) return 0.5; const p = this.r.g.focus; let d = 1e9; for (const a of this.r.amigos.values()) if (!a.bot) d = Math.min(d, Math.hypot(a.pos.x - p.x, a.pos.z - p.z)); return d < 30 && this.w?.bin ? 0.05 : d < 240 ? 0.095 : d < 600 || !this.aberta ? 0.3 : 0.6; }
  envia(e) { for (const w of [this.w, ...this.mais]) this.segue(w, e); }
  // A rua de todos (js/mod/juntos.js): o andamento dos carros e da gente em bytes, e o que cada um é por texto. para: só a essa pessoa
  get rua() { return !!this.w?.rua && this.w.readyState === 1; }
  ruaB(B) { for (const w of [this.w, ...this.mais]) if (w?.rua && w.readyState === 1 && w.bufferedAmount < 2500) w.send(B); }
  ruaJ(L, a) { const s = JSON.stringify(a ? { rua: L, a } : { rua: L }); for (const w of a ? [this.ve(a)] : [this.w, ...this.mais]) if (w?.rua && w.readyState === 1 && w.bufferedAmount < 16000) w.send(s); }
  segue(w, e) {
    if (w?.readyState !== 1 || w.bufferedAmount > 8000) return; const T = agora(), U = w.ult, d = {}, tudo = !U.x; let n = 0; U.x ||= {};
    for (const k of w.bin ? FIXAS : CHAVES) { const v = w.bin && k === 'c' && e.c ? e.c.slice(0, 3) : e[k] ?? null, s = JSON.stringify(v); if (U[k] === s) continue; U[k] = s; d[k] = v; n++; }
    const X = e.x || {}, x = {}; let m = 0; for (const k of new Set([...Object.keys(X), ...Object.keys(U.x)])) { const s = k in X ? JSON.stringify(X[k]) : null; if (U.x[k] === s || (s === null && !(k in U.x))) continue; if (s === null) { delete U.x[k]; x[k] = null; } else { U.x[k] = s; x[k] = X[k]; } m++; }
    if (tudo && !m) { d.x = null; n++; } else if (m) { d.x = x; n++; } if (n || T - (w.envT || 0) > 4000) { w.envT = T; if (!w.bin || !n) d.t = e.t; w.send(JSON.stringify(d)); } if (!w.bin) return;
    // O movimento vai apertado, e só se alguma coisa mexeu. Com a rede entupida salta-se esta vez: a seguir vai um mais novo
    if (w.bufferedAmount > 1200) return; const B = new Uint8Array(CARRO + 1), k = aperta(e, B, 1) + 1, v = w.mov; B[0] = 1; if (v?.length === k) { let i = 5; while (i < k && v[i] === B[i]) i++; if (i === k) return; } w.mov = B.subarray(0, k); w.envT = T; w.send(w.mov);
  }
}
