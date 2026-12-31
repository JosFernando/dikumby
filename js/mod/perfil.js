// Perfil: quem se é, como se anda vestido e o que já se fez.
// Para os outros módulos (n.m.perfil): nome, av, abre(), roupas, tem(id), da(id), veste(id), foto(canvas, id); ver o fim da classe.
import { TOTAL, migra, quantos } from '../vida/capitulos.js';
import { BARCOS } from '../barco.js';
import { perto as aguaPerto } from '../veiculos/agua.js';
import { lookDe, preparaGente, primeiraFornada } from '../people.js';
import { el } from '../nucleo.js';
import { fmtKz } from '../util.js';
import { SEA } from '../materials.js';
import { zona } from '../bairros.js';
import { MODELOS, CIMA, BAIXO, CABELO, CORES, PADROES, acerta, escreve, le, valido, calhas } from '../perfil/aspecto.js';
import { Estudio, icone, nomeDe } from '../perfil/estudio.js';
import { Fotos } from '../perfil/fotos.js';
import { CSS } from '../perfil/estilo.js';
import { FEITOS, metaDe, nomeDoFeito, tituloDe } from '../perfil/feitos.js';
import { BAIRROS, regra, arruma, arrumaFrase, regraFrase, trocaFala, VIZINHOS, AO_CHEGAR } from '../perfil/quem.js';
import { loja, daRoupa, temPeca, pecasDe, idDe, poePeca } from '../perfil/roupas.js';
import { cartao, noTelemovel, naSala } from '../perfil/cartao.js';
import { Menus } from '../perfil/menus.js';
import { ondeE, temBanda, EscolheBanda, CSS_BANDA, MARGINAL } from '../perfil/banda.js';

const $ = s => document.querySelector(s), sorte = L => L[(Math.random() * L.length) | 0];
export const SEMANA = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const contas = () => ({ pe: 0, roda: 0, barco: 0, nado: 0, chuva: 0, danca: 0, madrugada: 0, nascer: 0, casa: 0, pano: 0, domingueiro: 0, dias: 0, detido: 0, morto: 0, queda: 0, ko: 0, rico: 0, peças: 0, trocas: 0, amigos: 0, carros: [], bairros: [], salas: [], musicas: [] });
// O que um conjunto guardado muda: a roupa, o cabelo e os adereços; o corpo e o rosto ficam
const ROUPA = ['cabelo', 'cabeloC', 'barba', 'batom', 'oculos', 'oculosC', 'brincos', 'colar', 'pulso', 'chapeu', 'chapeuC', 'cima', 'cimaC', 'cimaP', 'cimaD', 'baixo', 'baixoC', 'baixoP', 'baixoD', 'pes', 'pesC', 'pesD', 'mochila', 'mochilaC', 'lencoP'];

export default class Perfil {
  constructor(g) {
    this.g = g; const n = g.n; this.limpa(); this.fotos = new Fotos(g); this.est = new Estudio(g, this.fotos); this.menus = new Menus(g); n.estilo('perfil', CSS); n.estilo('banda', CSS_BANDA); this.novo = null; this.vai = false; this.tg = this.ts = 0; this.fila = []; this.cx = el('aside'); this.cx.id = 'feito'; this.cx.hidden = true; this.cx.setAttribute('role', 'status'); $('#hud').append(this.cx);
    // «Novo jogo» passa primeiro pelo estúdio; testes automáticos entram logo (menos os que pedem window.__perfil)
    const begin = g.begin.bind(g), lobby = g.lobby.bind(g), ui = g.ui.bind(g); g.begin = c => { if (!c && g.state === 'menu' && !this.vai && !(navigator.webdriver && !window.__perfil)) { this.novoJogo(); return; } this.vai = false; begin(c); };
    g.lobby = on => { lobby(on); if (on) { this.abreSala(); /* quem ainda não disse de que banda é, diz antes de entrar */ const e = $('#s-entra'), f = e?.onclick; if (f) e.onclick = () => (!g.rede.nome || this.bandaRede ? f() : this.mudaBanda(f)); } else { this.sala = null; this.poeCorpo(); } }; g.ui = () => { ui(); this.menu(); const d = $('#o-dicas'); if (d) { d.checked = g.opt.dicas !== false; d.oninput = () => { g.opt.dicas = d.checked; g.guardaOpt(); }; } };
    // As falas da história seguem o nome e o tratamento de quem joga
    for (const [o, f, i] of [[g.hud, 'say', [0, 1]], [g.hud, 'toast', [0]], [g.hud, 'banner', [0, 1]], [g.vida.fala, 'diz', [1]]]) { const a = o[f].bind(o); o[f] = (...x) => { if (this.nome !== 'Kiala' || this.trato === 'ele') { const eu = f === 'say' ? x[0] === 'Kiala' || x[0] === this.nome : f === 'diz' ? x[0] === g.player : true; for (const k of i) x[k] = trocaFala(x[k], this.nome, this.trato === 'ele', eu); } return a(...x); }; }
    n.ouve('comeca', () => this.comeca()); n.ouve('comprou', (t, d) => this.fardo(t, d)); n.ouve('missao', (i, ok) => { if (ok) this.remata(); }); n.ouve('biscate', (i, ok) => { if (ok && Math.random() < 0.5) this.remata(); }); n.ouve('morto', () => { this.c.morto++; }); n.ouve('detido', () => { this.c.detido++; });
    n.ouve('ko', (e, a) => { if (a === g.player || a?.isPlayer) this.c.ko++; }); n.ouve('entrou', id => this.junta('salas', id)); n.ouve('entrouCarro', v => this.junta('carros', v?.S?.nome || v?.kind)); n.ouve('musica', f => this.junta('musicas', f?.id ?? f?.titulo ?? f?.nome ?? f));
    n.app({ id: 'perfil', nome: 'Perfil', cor: '#d9531e', letra: 'P', ordem: 14, icone: desenhaApp, abre: (c, h) => noTelemovel(this, c, h) }); $('#pperfil')?.addEventListener('click', () => this.abre());
    const D = (id, titulo, txt, toque, quando, grupo = 'Tu') => n.dica({ id, titulo, txt, toque, quando, grupo });
    D('perfil', 'O teu perfil', 'Na pausa (<b>Esc</b>) está o <b>Perfil</b>: roupa, conquistas e o teu cartão.', 'Na pausa está o Perfil: roupa, conquistas e o teu cartão.', () => g.time - (this.t0 || 0) > 75 && !g.police.level); D('molhado', 'Roupa molhada', 'Secas sozinho num minuto. Ao sol é mais depressa.', '', () => this.molhado > 0.6 && !g.player.swim); D('sujo', 'Roupa suja', 'Cair suja a roupa. A chuva e o mar lavam-na.', '', () => this.sujo > 0.4 && g.player.st === 'foot'); D('domingo', 'É domingo', 'Ao domingo a cidade veste-se melhor: panos, vestidos e fatos.', '', () => this.domingo && g.time - (this.t0 || 0) > 20, 'Rua');
    /* a gente da rua onde se vai começar fica feita enquanto se está no menu */ this.nF = g.Q?.peds > 14 ? 16 : 10; this.adianta = () => { this.af = 0; const F = this.vem || g.focus; if (g.state === 'play' || (g.state === 'menu' && !primeiraFornada(F.x, F.z, this.nF))) return; this.af = requestAnimationFrame(this.adianta); }; this.af = requestAnimationFrame(this.adianta);
  }
  limpa() { this.bd = 0; this.nome = 'Kiala'; this.alcunha = ''; this.bairro = ''; this.frase = ''; this.trato = 'ela'; this.av = ''; this.titulo = ''; this.feitos = {}; this.c = contas(); this.minhas = new Set(); this.conj = [null, null, null, null, null, null]; this.dia = 0; this.molhado = this.sujo = 0; this.tv = -999; this.zn = undefined; }
  get nDia() { const C = this.g.comum; return C?.on ? C.semana : (this.dia + 5) % 7; }
  get domingo() { return this.nDia === 0; }
  get semana() { return SEMANA[this.nDia]; }
  get ele() { return this.trato === 'ele'; }
  get chama() { return this.alcunha || this.nome; }
  get tituloNome() { return tituloDe(this.titulo, this.feitos, this.ele); }
  // Onde se começa: na banda de quem joga. Sem banda (jogos antigos, testes) ou com a malta na Marginal, nada
  // Quem já tem casa sua começa à porta dela, com o carro na rua ao lado; os outros, na banda
  partida() {
    if (this.marginal) return null; const c = this.g.city, H = this.g.n.m.casas?.aPorta?.(); if (H) { if (this.pH?.id !== H.id || this.pH.x !== H.x) { let r = null; try { r = this.g.n.m.frota?.lugarLivre({ L: 4.3, W: 1.8, H: 1.5 }, H, 3, 60); } catch { /* a cidade ainda não tem lugares: fica à frente da porta */ } this.pH = { ...H, nome: zona(H.x, H.z)?.[0] || 'Luanda', legenda: 'À porta de casa', carro: r || { x: H.x + H.nx * 6, z: H.z + H.nz * 6, yaw: H.yaw }, missao: (this.bairro && ondeE(this.bairro, c)?.missao) || [-351, 18] }; } return this.pH; }
    if (!this.bairro) return null; if (this.pB?.nome !== this.bairro) this.pB = ondeE(this.bairro, c); return this.pB;
  }
  get bandaRede() { const o = this.g.opt.rede?.banda; return o === MARGINAL || temBanda(o) ? o : temBanda(this.bairro) ? this.bairro : ''; }
  prepara(nome) { const P = ondeE(nome, this.g.city); if (!P || this.vem?.nome === nome) return; this.vem = P; this.nF += 5; if (!this.af) this.af = requestAnimationFrame(this.adianta); }
  // Na entrada com amigos: a banda, ou a Marginal, onde se junta a malta
  mudaBanda(depois) {
    const g = this.g; if (this.pick) return; const fim = () => { this.pick.fecha(); this.pick = null; }; const P = this.pick = new EscolheBanda(g, { escolhida: this.bandaRede, marginal: true, teclas: true, ok: depois ? 'Entrar na cidade' : 'Pronto', muda: v => this.prepara(v), pronto: v => { fim(); g.opt.rede = { ...g.opt.rede, banda: v }; g.guardaOpt(); naSala(this); depois?.(); }, desiste: fim }); document.body.append(P.el); P.abre(); g.audio.ui?.(1);
  }
  ficha() { return { nome: this.nome, alcunha: this.alcunha, bairro: this.bairro || 'Sambizanga', frase: this.frase, trato: this.trato, tratoFixo: true }; }
  // Quem vem de uma gravação antiga ainda não tem avatar: o ponto de partida é a figura com que andava
  aspecto() { const a = le(this.av); if (a) return a; const v = (this.g.player?.b?.variant || 0) % 6, b = le(MODELOS[0][2]); return acerta({ ...b, cabelo: CABELO.findIndex(c => c.id === 'afro'), cimaC: [9, 7, 21, 1, 10, 15][v], baixoC: [33, 33, 33, 32, 5, 33][v] }); }

  // ---------- Gravar e ler ----------
  guarda() { const c = {}; for (const k in this.c) { const v = this.c[k]; if (Array.isArray(v) ? v.length : v) c[k] = typeof v === 'number' ? Math.round(v) : v; } return { v: 1, n: this.nome, a: this.alcunha, b: this.bairro, f: this.frase, t: this.trato, bd: this.bd, av: this.av, ti: this.titulo, ft: this.feitos, c, p: [...this.minhas], j: this.conj, d: this.dia }; }
  le(o) {
    this.limpa(); if (!o || typeof o !== 'object') return; const T = (v, m) => (typeof v === 'string' ? v.slice(0, m) : ''), n = arruma(T(o.n, 20)).trim(), a = arruma(T(o.a, 20)).trim(), f = arrumaFrase(T(o.f, 40)).trim(); if (!regra(n)) this.nome = n; if (!regra(a, { vazio: true })) this.alcunha = a; if (BAIRROS.includes(o.b)) this.bairro = o.b; if (!regraFrase(f)) this.frase = f; if (o.t === 'ele') this.trato = 'ele'; if (o.bd) this.bd = 1; if (valido(o.av)) this.av = o.av; this.titulo = T(o.ti, 12);
    if (o.ft && typeof o.ft === 'object') for (const x of FEITOS) if (o.ft[x[0]]) this.feitos[x[0]] = 1; if (o.c && typeof o.c === 'object') for (const k in this.c) { const v = o.c[k]; if (Array.isArray(this.c[k])) { if (Array.isArray(v)) this.c[k] = v.slice(0, 200); } else if (Number.isFinite(v)) this.c[k] = v; } if (Array.isArray(o.p)) this.minhas = new Set(o.p.filter(x => typeof x === 'string').slice(0, 200)); if (Array.isArray(o.j)) this.conj = this.conj.map((_, i) => (valido(o.j[i]) ? o.j[i] : null)); if (Number.isFinite(o.d)) this.dia = o.d | 0;
  }
  // Chamado ao começar: jogo novo (com o que veio do estúdio), gravação com perfil, ou gravação antiga (fica como estava)
  carrega(o) { const r = this.novo; this.novo = null; this.le(o); this.primeira = true; if (!r) return; if (!r.sala || !this.g.saved) this.define(r); else { if (r.av !== this.av) { this.av = r.av; this.guardaPecas(r.av); } if (r.ficha.bairro) this.bairro = r.ficha.bairro; } }
  guardaPecas(av) { for (const id of pecasDe(le(av))) if (!temPeca(this.minhas, id)) this.minhas.add(id); this.veRoupa(); }
  define({ av, ficha: f }) { this.av = av; this.nome = f.nome; this.alcunha = f.alcunha; this.bairro = f.bairro; this.frase = f.frase; this.trato = f.trato; this.guardaPecas(av); }
  comeca() { const g = this.g; this.vem = null; if (!this.bd && this.partida()) { this.bd = 1; if (g.saved && !this.fresco) g.hud.toast(`Agora começas na tua banda, ${this.bairro}. Para mudar, abre o Perfil.`); } this.fresco = false; const B = this.partida(); if (B) g.n.daqui(0.1, () => { if (B.chata && (!this.chata || this.chata.removed)) { /* na cidade de todos pode lá estar o barco de outra pessoa: põe-se o nosso ao lado */ const S = g.n.m.transportes, q = S && aguaPerto(g, 'chata', BARCOS.chata, B.chata.x, B.chata.z, B.chata.yaw, { raio: 38, sai: 6 }), v = this.chata = S?.cria('chata', { ...B.chata, ...q, cor: '#2f7f46' }); if (v) { v.keep = v.owned = true; v.amarra = { x: v.pos.x, z: v.pos.z, yaw: q?.yaw ?? B.chata.yaw, folga: 0.6 }; } } if (Math.hypot(g.focus.x - B.x, g.focus.z - B.z) < 40) g.n.m.frota?.aPorta(B.carro); }); this.t0 = g.time; this.hora = g.sky.hour; this.stA = g.player.st; this.poeCorpo(); }
  // Veste o jogador com o aspecto de agora (sem avatar, fica a figura de sempre)
  poeCorpo() { const p = this.g.player, l = this.av ? lookDe(this.av) : this.g.state === 'play' ? 'kiala' : 'base'; if (p.st === 'rag') { this.falta = true; return; } this.falta = false; if ((p.look || 'base') === l) return; p.vestir(0, l); }

  // ---------- Menu inicial, jogo novo e sala dos amigos ----------
  menu() { const s = this.g.saved; if (!s) return; this.le(s.mod?.perfil); if (this.bairro) this.prepara(this.bairro); const c = $('#cont'); if (c) { c.textContent = 'Jogar só'; const d = quantos(migra(s.mod?.historia)); c.append(el('small', '', `${this.nome} · ${d >= TOTAL ? 'história completa' : `${d} de ${TOTAL} capítulos`} · ${fmtKz(s.money ?? 1500)}`)); } }
  novoJogo() {
    const g = this.g, s = g.saved, m = MODELOS[0]; if (this.est.on) return; g.audio.start?.(); this.est.abre({ modo: 'novo', a: le(m[2]), ficha: { nome: 'Kiala', alcunha: '', bairro: 'Sambizanga', frase: '', trato: 'ela', deModelo: true }, aviso: s ? `Já há um jogo gravado (${this.nome}, ${fmtKz(s.money ?? 1500)}). Ao entrar, este fica no lugar dele.` : '', banda: v => this.prepara(v), pronto: r => { g.toque(); g.quando(() => { this.novo = r; this.vai = this.fresco = true; g.fadeV = 1; g.fade(0); g.begin(false); g.save(); }); } });
  }
  // Primeira vez no jogo online: a ficha é só o nome, a figura (já sai uma ao acaso) e a banda, e entra-se logo na cidade
  inscreve(pronto) { const g = this.g; if (this.est.on) return; /* uma figura ao acaso, mas vestida para a rua e de corpo equilibrado; o resto escolhe-se no estúdio */ let av = calhas(); for (let i = 0; i < 60; i++) { const a = le(av); if (!CIMA[a.cima]?.praia && !BAIXO[a.baixo]?.praia && a.pele < 9 && !a.mochila && a.altura > 2 && a.largura < 7 && a.largura > 2 && a.forca > 2) break; av = calhas(); } g.audio.start?.(); this.est.abre({ modo: 'novo', aba: 'quem', a: le(av), ficha: { nome: '', alcunha: '', bairro: 'Sambizanga', frase: '', trato: le(av).corpo ? 'ela' : 'ele' }, aviso: 'Vais jogar com gente que não conheces. Não digas a ninguém onde moras nem o teu número.', banda: v => this.prepara(v), pronto }); }
  // No menu inicial, quem já tem jogo guardado muda o nome, a figura ou a banda sem entrar primeiro
  mudaNoMenu(depois) {
    const g = this.g; if (this.est.on || g.state !== 'menu') return; if (!this.av) this.guardaPecas(escreve(this.aspecto())); this.est.abre({ modo: 'sala', a: this.aspecto(), ficha: this.ficha(), tem: (c, i) => { const id = idDe(c, i); return !id || temPeca(this.minhas, id); }, preco: (c, i) => daRoupa(idDe(c, i))?.preco, banda: v => this.prepara(v), pronto: r => { const f = r.ficha; Object.assign(this, { nome: f.nome, alcunha: f.alcunha, bairro: f.bairro, frase: f.frase, trato: f.trato, av: r.av }); if (g.meio) this.poeCorpo(); else (g.saved.mod ||= {}).perfil = this.guarda(); g.rede.nome = ''; g.guardaSalvo(); this.menu(); depois?.(); } });
  }
  // Entrada com amigos: o mesmo avatar do jogo; quem ainda não tem um recebe um ao acaso e pode mudá-lo
  abreSala() { const R = this.g.rede, o = this.g.opt.rede || {}; this.sala = { av: this.escolhida || this.av || (valido(o.av) ? o.av : calhas()) }; if (!R.nome && this.g.saved && this.nome) { R.nome = this.nome; $('#s-nome').value = this.nome; } naSala(this); this.vesteSala(); }
  vesteSala() { const p = this.g.player; p.vestir(0, lookDe(this.sala.av)); p.b.root.position.copy(p.pos); }
  mudaSala() { const g = this.g, R = g.rede; this.est.abre({ modo: 'sala', a: le(this.sala.av), ficha: { nome: R.nome || 'Amigo', trato: 'ela' }, abas: ['modelos', 'corpo', 'rosto', 'cabelo', 'cima', 'baixo', 'pes', 'extras'], pronto: r => { this.sala.av = this.escolhida = r.av; g.opt.rede = { ...g.opt.rede, nome: R.nome, av: r.av }; g.guardaOpt(); naSala(this); this.vesteSala(); }, desiste: () => this.vesteSala() }); }
  // Chamado por rede.entra() antes de começar; devolve o avatar com que se entra
  entraNaSala(nome) { const s = this.sala || {}, av = valido(s.av) ? s.av : this.av || calhas(), a = le(av); this.novo = { sala: true, av, ficha: { nome: regra(nome) ? 'Kiala' : arruma(nome).trim(), alcunha: '', bairro: temBanda(this.bandaRede) ? this.bandaRede : '', frase: '', trato: a.corpo ? 'ela' : 'ele' } }; this.marginal = this.bandaRede === MARGINAL; this.vai = this.fresco = true; this.ir = this.g.rede.aberta ? 0 : this.g.time + 40; return av; }

  // ---------- Cartão, guarda-roupa e espelho ----------
  // aba: nada = cartão; 'roupa' = provar o que se tem; 'espelho' = tudo; 'conquistas' = a lista
  abre(aba) { const g = this.g; if (g.state !== 'play' || this.est.on || g.cut || g.dying) return; if (aba === 'roupa' || aba === 'espelho') { this.espelho(aba === 'roupa'); return; } return cartao(this, aba); }
  espelho(soRoupa, aba) {
    const g = this.g; if (this.est.on || g.state !== 'play') return; if (!this.av) this.guardaPecas(escreve(this.aspecto())); if (g.player.st === 'rag') { g.hud.toast('Levanta-te primeiro', 'alerta'); return; } const era = g.menuOpen; this.est.abre({ modo: 'muda', a: this.aspecto(), ficha: this.ficha(), aba, abas: soRoupa ? ['cabelo', 'cima', 'baixo', 'pes', 'extras'] : ['corpo', 'rosto', 'cabelo', 'cima', 'baixo', 'pes', 'extras', 'quem'], tem: (c, i) => { const id = idDe(c, i); return !id || temPeca(this.minhas, id); }, preco: (c, i) => daRoupa(idDe(c, i))?.preco, pronto: r => { this.muda(r); if (this.h) this.h.refaz(); else if (!era) g.resume(); }, desiste: () => { if (this.h) this.h.refaz(); else if (!era) g.resume(); } });
  }
  // A cadeira de um salão: só o cabelo e, na barbearia, a barba. Devolve { av, ficha } sem o vestir ainda, ou null se ficou tudo na mesma (js/portas/servicos.js)
  cabeleireiro(barba) { return this.empresta({ aba: 'cabelo', abas: barba && !this.aspecto().corpo ? ['cabelo', 'barba'] : ['cabelo'], confirma: 'É este' }).then(r => (r && r.av !== this.av ? r : null)); }
  // O espelho de uma loja de roupa: prova-se tudo e paga-se o que ainda não é nosso. preco(kz) → kz. Devolve true se se saiu de lá com outra roupa
  provador(preco) { const n = this.g.n, kz = (c, i) => preco(daRoupa(idDe(c, i))?.preco || 0), tem = (c, i) => { const id = idDe(c, i); return !id || temPeca(this.minhas, id); }; return this.empresta({ aba: 'cima', abas: ['cima', 'baixo', 'pes', 'extras'], tem, preco: kz, compra: L => { if (!n.paga(L.reduce((t, [c, i]) => t + kz(c, i), 0), 'Roupa nova')) return false; for (const [c, i] of L) this.minhas.add(idDe(c, i)); this.c.peças += L.length; return true; } }).then(r => { if (!r || r.av === this.av) return false; this.muda(r); return true; }); }
  empresta(o) { const g = this.g; if (this.est.on || g.state !== 'play') return Promise.resolve(null); if (!this.av) this.guardaPecas(escreve(this.aspecto())); const era = g.menuOpen, fim = r => { if (!era) g.resume(); return r; }; return new Promise(ok => { this.est.abre({ modo: 'muda', a: this.aspecto(), ficha: this.ficha(), ...o, pronto: r => ok(fim(r)), desiste: () => ok(fim(null)) }); }); }
  muda({ av, ficha: f }) { const g = this.g, novo = f && f.nome !== this.nome; if (f) { this.nome = f.nome; this.alcunha = f.alcunha; this.bairro = f.bairro; this.frase = f.frase; this.trato = f.trato; } this.visto(av); if (novo) g.hud.toast(`Agora tratam-te por ${this.nome}`, 'bom'); g.save(); }
  visto(av) { if (av === this.av) return; this.av = av; this.c.trocas++; this.veRoupa(); this.poeCorpo(); this.g.audio.ruido?.('o_pano', 0.45); }
  veRoupa() { const a = this.aspecto(), p = x => x > 7 && x < 16; if (CIMA[a.cima].id === 'vpano' || (p(a.cimaP) && p(a.baixoP) && !CIMA[a.cima].inteiro)) this.c.pano = 1; this.fina = /^(blazer|bubu|vpano|panos|vestido|malha)$/.test(CIMA[a.cima].id) || BAIXO[a.baixo].id === 'saiap' || (CIMA[a.cima].id === 'camisa' && BAIXO[a.baixo].id === 'fato'); }
  // Seis conjuntos guardados
  guardaConj(i) { this.conj[i] = this.av || escreve(this.aspecto()); this.g.save(); }
  vesteConj(i) { const t = le(this.conj[i]); if (!t) return false; const a = this.aspecto(); for (const k of ROUPA) if (!(t.corpo !== a.corpo && (k === 'barba' || k === 'batom'))) a[k] = t[k]; this.visto(escreve(a)); this.g.save(); return true; }

  // ---------- Roupa comprada ----------
  // Lista para as lojas, já filtrada pelo corpo: { id, nome, parte, preco, cor, loja, aspecto }
  get roupas() { return loja(this.aspecto().corpo); }
  tem(id) { const p = daRoupa(id, this.aspecto().corpo); return p?.parte === 'conjunto' ? pecasDe(p.aspecto).every(x => temPeca(this.minhas, x)) : temPeca(this.minhas, id); }
  // Recebe uma peça (ou um conjunto inteiro). Falso se não existe ou já a tinha
  da(id, calado) { const p = daRoupa(id, this.aspecto().corpo); if (!p || this.tem(id)) return false; const L = p.parte === 'conjunto' ? pecasDe(p.aspecto).filter(x => !temPeca(this.minhas, x)) : [id]; for (const x of L) this.minhas.add(x); this.c.peças += L.length; if (!calado) this.g.hud.toast(`${p.nome}: já está no teu guarda-roupa`, 'bom'); return true; }
  veste(id) { const p = daRoupa(id, this.aspecto().corpo); if (!p || !this.tem(id)) return false; this.visto(escreve(poePeca(this.aspecto(), p))); this.g.save(); return true; }
  // Como se fica com a peça (texto do aspecto), para o espelho de uma loja: new Body(g, lookDe(prova(id)))
  prova(id) { const p = daRoupa(id, this.aspecto().corpo); return p ? escreve(poePeca(this.aspecto(), p)) : this.av || escreve(this.aspecto()); }
  // Desenha num <canvas> quadrado a pessoa de agora, com a peça se for dada. plano: ver PLANOS em perfil/fotos.js
  foto(canvas, id, plano, lado = 192) { const p = id && daRoupa(id, this.aspecto().corpo), a = p ? poePeca(this.aspecto(), p) : this.aspecto(); this.fotos.pede(a, plano || PLANO[p?.parte] || 'retrato', canvas, { lado, lod: plano || p ? 1 : 0 }); this.revela(); }
  revela() { if (this.rv) return; this.rv = true; const t = () => { const F = this.fotos; if (this.est.on) { this.rv = false; return; } if (this.g.pronta) F.passo(); if (F.fila.length || F.pend) { requestAnimationFrame(t); return; } this.rv = false; clearTimeout(this.rt); this.rt = setTimeout(() => { if (!this.rv && !this.est.on && !this.h) F.fecha(); }, 4000); }; requestAnimationFrame(t); }
  // O fardo da zungueira: às vezes sai uma peça que não se tinha, senão uma camisola de cores ao acaso
  fardo(t) {
    if (t !== 'roupa' || !this.av) return; const g = this.g, L = this.roupas.filter(p => p.parte !== 'conjunto' && p.preco <= 6000 && !this.tem(p.id)); if (L.length && Math.random() < 0.4) { const p = sorte(L); this.da(p.id, true); this.veste(p.id); g.hud.toast(`Saiu do fardo: ${p.nome.toLowerCase()}. É tua!`, 'bom'); return; }
    const a = this.aspecto(), c = le(calhas(Math.random, { corpo: a.corpo })), i = sorte([0, 1, 4, 6]); Object.assign(a, { cima: i, cimaC: c.cimaC, cimaD: c.cimaD, cimaP: sorte([0, 0, 1, 2, 3, 4]) }); this.visto(escreve(a)); g.hud.toast(`Do fardo: ${nomeDe('cima', i).toLowerCase()}, ${CORES[a.cimaC][1]}${a.cimaP ? ', ' + PADROES[a.cimaP] : ''}`, 'bom');
  }

  // ---------- Conquistas ----------
  junta(k, v) { v = String(v ?? '').slice(0, 40); const L = this.c[k]; if (v && !L.includes(v) && L.length < 200) L.push(v); }
  veFeitos() {
    const g = this.g, L = FEITOS.filter(f => { if (this.feitos[f[0]]) return false; try { return f[3](this.c, g) >= metaDe(f, g); } catch { return false; } }); if (!L.length) { this.primeira = false; return; } let kz = 0; for (const f of L) { this.feitos[f[0]] = 1; kz += f[5]; g.n.avisa('conquista', f[0], nomeDoFeito(f, this.ele)); } g.player.money += kz;
    // Quem já vinha a jogar recebe tudo de uma vez, sem enchente de avisos
    if (this.primeira && L.length > 2) this.fila.push([`${L.length} conquistas`, `Pelo que já tinhas feito${kz ? ' · +' + fmtKz(kz) : ''}`]); else for (const f of L) this.fila.push([nomeDoFeito(f, this.ele), f[2] + (f[5] ? ' · +' + fmtKz(f[5]) : '')]); this.primeira = false;
  }
  mostraFeito(dt) { if (this.g.n.act?.nome === 'corrida' || this.g.menuOpen) return; /* com um painel aberto a medalha espera: não tapa o título */ if (this.g.avisos) { const f = this.fila.shift(); if (f) this.g.avisos.poe({ k: 'feito', t: f[0], txt: f[1], som: () => this.g.audio.success?.() }); return; } this.tf = (this.tf || 0) - dt; if (this.tf > 0 || this.g.cut || (this.cx.hidden && !$('#banner').hidden)) return; if (!this.cx.hidden) { this.cx.hidden = true; this.tf = 0.5; return; } const f = this.fila.shift(); if (!f) return; this.cx.textContent = ''; const d = el('div'); d.append(el('small', '', 'Conquista'), el('strong', '', f[0]), el('span', '', f[1])); this.cx.append(icone('medalha'), d); this.cx.hidden = false; this.tf = 5; this.g.audio.success?.(); }
  // Depois de um êxito, a frase do vidro de trás sai pela boca fora
  remata() { if (!this.frase) return; const g = this.g; g.n.daqui(5.5, () => { const p = g.player; if (!g.cut && p.st === 'foot') g.vida.fala.diz(p.car || p, this.frase, 3.4, p.car ? 2.2 : 2.05); }); }

  // ---------- Ciclo ----------
  antes(dt) { this.est.antes(dt); }
  update(dt) {
    const g = this.g, p = g.player, c = this.c, v = p.car, S = g.sky, dentro = !!(g.n.dentro || g.dentro); this.tg -= dt; if (this.tg <= 0) this.tg = preparaGente() ? 0 : 0.25;
    if (this.falta && p.st === 'foot') this.poeCorpo(); if (p.st !== this.stA) { if (p.st === 'rag') { c.queda++; this.sujo = Math.min(1, this.sujo + 0.42); } this.stA = p.st; }
    if (v) { if (!p.alheio && p.speed > 0.5) c[v.boat ? 'barco' : 'roda'] += p.speed * dt; } else if (p.st === 'foot') { if (p.swim) c.nado += p.speed * dt; else if (p.speed > 0.4 && p.speed < 12) c.pe += p.speed * dt; if (p.danca) c.danca += dt; }
    // Molhado: na água de repente, à chuva aos poucos; seca em pouco mais de um minuto. A água leva a sujidade
    const agua = p.swim || (p.st === 'rag' && p.pos.y < SEA - 0.1), chuva = !dentro && S.rain > 0.15 && (!v || v.boat || !!v.assento); if (agua) { this.molhado = 1; this.sujo = Math.max(0, this.sujo - dt * 0.25); } else if (chuva) { this.molhado = Math.max(this.molhado - dt / 90, Math.min(0.88, this.molhado + dt * S.rain / 14)); this.sujo = Math.max(0, this.sujo - dt * 0.03); if (!v && S.rain > 0.35) c.chuva += dt; } else if (this.molhado > 0) this.molhado = Math.max(0, this.molhado - dt / (this.molhado > 0.75 ? 34 : S.hour > 7 && S.hour < 18 && S.cloud < 0.6 ? 62 : 90));
    if (this.molhado > 0.62 && !agua && !v && p.st === 'foot' && !chuva) { this.tp = (this.tp || 0) - dt; if (this.tp < 0) { this.tp = 0.16 + (1 - this.molhado) * 1.2; g.fx.smoke.add({ x: p.pos.x + (Math.random() - 0.5) * 0.4, y: p.pos.y + 0.35 + Math.random() * 0.8, z: p.pos.z + (Math.random() - 0.5) * 0.4, l: 0.42, s0: 0.026, s1: 0.03, r: 0.72, g: 0.85, b: 0.92, a: 0.6, grav: 9, drag: 0.2, floor: p.pos.y + 0.02 }); } }
    this.tinge(p.b, this.molhado, this.sujo); if (g.rede.on) for (const a of g.rede.amigos.values()) if (a.b) { a.mo = a.a & 2 ? 1 : chuva ? Math.min(0.85, (a.mo || 0) + dt * S.rain / 14) : Math.max(0, (a.mo || 0) - dt / 70); this.tinge(a.b, a.mo, 0); }
    // Numa cidade só de amigos, quem começa longe pode ir ter com eles de uma vez
    if (this.ir) { const m = g.rede.on && !g.rede.ponte?.aberta && g.rede.malta()[0]; if (g.time > this.ir) this.ir = 0; else if (m && Math.hypot(m.pos.x - g.focus.x, m.pos.z - g.focus.z) > 60 && g.n.accao('irter', `Ir ter com ${m.nome}`, { d: 2.6, tecla: 'N' })) { this.ir = 0; g.rede.junta(m); } }
    this.mostraFeito(dt); this.ts -= dt; if (this.ts <= 0) { this.ts = 1; this.segundo(); }
  }
  tinge(b, m, s) { const u = b?.mesh?.material?.userData?.u?.uEst?.value; if (u && (Math.abs(u.x - m) > 0.004 || Math.abs(u.y - s) > 0.004 || (!m && u.x) || (!s && u.y))) u.set(m, s); }
  // Uma vez por segundo: dia, bairro, conquistas
  segundo() {
    const g = this.g, c = this.c, p = g.player, P = p.car ? p.car.pos : p.pos, h = g.sky.hour, dentro = !!(g.n.dentro || g.dentro); if (this.hora > 20 && h < 5) { this.dia++; c.dias++; if (this.domingo) g.hud.toast('Já é domingo em Luanda'); } this.hora = h; c.rico = Math.max(c.rico, p.money); if (g.rede.on) c.amigos = Math.max(c.amigos, g.rede.gente().length); const M = g.audio.st; if (p.car && !p.car.boat && Number.isInteger(M) && !g.n.m.musica?.toca) this.junta('musicas', 'e' + M); if (this.domingo && this.fina && this.av) c.domingueiro = 1;
    if (!dentro) { if (h >= 3 && h < 4 && !p.car) c.madrugada = 1; if (h >= 5.7 && h < 6.8 && !c.nascer && this.aoPeDoMar(P)) c.nascer = 1; const z = zona(P.x, P.z)?.[0]; if (z && z !== this.zn) { this.zn = z; this.junta('bairros', z); if (z === this.bairro) { c.casa = 1; this.porDizer = g.time + 4; } } if (this.porDizer && g.time > this.porDizer) this.cumprimenta(); } this.veFeitos();
  }
  aoPeDoMar(P) { const C = this.g.city; for (let i = 0; i < 8; i++) { const x = P.x + Math.sin(i * 0.785) * 45, z = P.z + Math.cos(i * 0.785) * 45; if (!C.inCity(x, z) && C.height(x, z) < SEA - 0.3) return true; } return false; }
  // No bairro de origem há sempre alguém que te conhece
  cumprimenta() {
    const g = this.g, p = g.player; if (this.zn !== this.bairro || g.time - this.tv < 300) { this.porDizer = 0; return; } if (!g.n.livre() || g.missions.run || g.police.level || p.speed > 4) { this.porDizer = g.time + 5; return; } this.porDizer = 0; this.tv = g.time; let m = 13, e = null; for (const o of g.peds.list) { if (o.officer || o.friend || o.posto || (o.st !== 'walk' && o.st !== 'idle')) continue; const d = o.pos.distanceTo(p.pos); if (d < m) { m = d; e = o; } }
    if (!e) { g.vida.fala.diz(p, AO_CHEGAR(this.nome, this.bairro), 3.8, 2.05); return; } e.st = 'idle'; e.t = 0; e.wt = 5; e.yaw = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); e.b.a.hold = 1; g.vida.fala.diz(e, VIZINHOS.diz(this.nome, this.alcunha, this.bairro, this.ele), 4.6, 2.1); g.audio.assobio?.(0.5);
  }
}
const PLANO = { cima: 'cima', baixo: 'baixo', pes: 'pes', chapeu: 'chapeu', mochila: 'mochila', oculos: 'rosto', brincos: 'brincos', colar: 'colar', pulso: 'pulso', conjunto: 'corpo' }, PING = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
// Ícone da aplicação: um cartão com retrato
function desenhaApp(x, t) { const u = t / 24; x.save(); x.scale(u, u); x.fillStyle = '#f4f1e6'; x.beginPath(); x.roundRect?.(3, 6, 18, 12.5, 1.6); if (!x.roundRect) x.rect(3, 6, 18, 12.5); x.fill(); x.fillStyle = '#173f86'; x.beginPath(); x.arc(8.2, 11, 2, 0, 7); x.fill(); x.beginPath(); x.ellipse(8.2, 16.4, 3.4, 2.6, 0, Math.PI, 0); x.fill(); x.fillRect(13, 9.6, 5.4, 1.4); x.fillRect(13, 12.4, 4, 1.4); x.fillStyle = '#ffc93c'; x.fillRect(3, 6, 18, 1.5); x.restore(); }
