// Gente da rua: junta as multidões, as conversas com escolhas, a memória de cada pessoa, as reacções, os momentos
// (fotografia, dança, discussão), as cenas de rua, os pequenos favores e os ofícios que se podem fazer.
import { Multidao, traje, MISTO } from '../gente/multidao.js';
import { Pessoas, OFICIOS } from '../gente/pessoas.js';
import { Conversa } from '../gente/conversa.js';
import { Reaccoes } from '../gente/reaccoes.js';
import { Momentos } from '../gente/momentos.js';
import { Cenas } from '../gente/cenas.js';
import { Jogos } from '../gente/jogos.js';
import { Favores } from '../gente/favores.js';
import { Andantes } from '../gente/andantes.js';
import { Escola, constroiEscola } from '../gente/escola.js';
import { Pelada, arrumaBolas } from '../gente/pelada.js';
import { Mercado } from '../gente/mercado.js';
import { POSE } from '../gente/poses.js';
import * as F from '../gente/falas.js';
import { CSS, Olho } from '../gente/guia.js';
import { com } from '../gente/vias.js';
import { gesticula, modoDe } from '../gente/gestos.js';
import { tipoZona } from '../gente/quem.js';
import { zona } from '../mapa.js';
import { VENDA } from '../vida.js';
import { fmtKz } from '../util.js';
import { el } from '../nucleo.js';
import { tempo } from '../legendas.js';
const { hypot, sin, cos, abs } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];

// As regras e os modos em vigor de que a rua dá conta: cada uma leva à sua lista (F.AGORA)
const daRegra = R => [R.peso < 0.9 && 'peso', R.cabeca > 1.1 && 'cabeca', R.cabeca < 0.9 && 'cabecinha', R.salto > 1.2 && 'salto', R.corre > 1.1 && 'corre', (R.forca > 1.2 || R.nitro) && 'forca', R.precos < 0.95 && 'barato', R.precos > 1.05 && 'caro', R.policia < 0.5 && 'folga', R.policia > 1.3 && 'dura', R.transito < 0.2 && 'vazio', R.transito > 1.2 && 'cheio', R.fogo === 0 && 'paz', R.vida < 0.7 && 'ferro', R.dura && 'rijo'].filter(Boolean);
const MODO = new Set(['peso', 'cabeca', 'cabecinha', 'salto', 'corre', 'forca', 'barato', 'caro', 'vazio', 'cheio', 'ferro', 'rijo']), LUXO = new Set(['cupe', 'domingo', 'sport', 'super', 'brisa', 'rua']);

// O que esta gente precisa na cidade: a escola com o recreio
export function constroi(c) { constroiEscola(c); arrumaBolas(c); }

export default class Gente {
  constructor(g) {
    const n = g.n; this.g = g; this.OFICIOS = OFICIOS; this.POSE = POSE; this.traje = traje; this.MISTO = MISTO; this.feitos = []; this.passos = []; this.W = []; this.d = 5; this.h0 = null; this.tf = 0; this.tb = 2; this.tp = 0; n.estilo('gente', CSS);
    this.pes = new Pessoas(g); this.mult = new Multidao(g); this.conv = new Conversa(this); this.reac = new Reaccoes(this); this.mom = new Momentos(this); this.olho = new Olho(g); this.jogos = new Jogos(this); this.cenas = new Cenas(this); this.favores = new Favores(this); this.andantes = new Andantes(this); this.escola = new Escola(this); this.pelada = new Pelada(this); this.mercado = new Mercado(this); g.peds.traz = (q, x, z) => this.pes.traz(q, x, z); g.peds.liga = (e, p) => this.pes.liga(e, p);
    n.app({ id: 'album', nome: 'Álbum', letra: 'A', cor: '#b8507f', ordem: 62, abre: c => { const L = this.mom.album; if (!L.length) { c.append(el('p', '', 'Ainda não tens fotografias. Pede uma a alguém na rua.')); return; } const d = el('div', 'gente-album'); for (const { c: q, txt } of L) { const f = el('figure'), k = el('canvas'); k.width = q.width; k.height = q.height; k.getContext('2d').drawImage(q, 0, 0); f.append(k, el('figcaption', '', txt)); d.append(f); } c.append(d); } });
    this.dicas();
  }
  dicas() {
    const g = this.g, n = g.n, pe = () => !g.player.car && !n.dentro, D = (id, titulo, txt, toque, quando) => n.dica({ id: 'gente:' + id, titulo, txt, toque, quando, grupo: 'Gente da rua' });
    D('fala', 'Falar com toda a gente', '<b>E</b> para falar. Os números escolhem a resposta.', 'Toca em Falar para conversar.', () => pe() && !!this.alvo);
    D('memoria', 'Quem te conhece', 'As pessoas lembram-se de ti, para o bem e para o mal.', '', () => this.pes.L.some(p => abs(p.rel) > 0.6));
    const of = k => () => pe() && this.alvo?.pes?.oficio === k; for (const [id, t, a, b] of [
      ['engraxador', 'Engraxador', 'Um brilho custa 500 Kz. Ou pega tu na escova e ganha.'], ['kinguila', 'Kínguila', 'Troca notas aqui. O preço muda todos os dias.'], ['saldo', 'Cartões de saldo', 'A raspadinha custa 200 Kz e às vezes dá prémio.'], ['ardina', 'Folha do Cacimbo', 'O jornal custa 200 Kz: câmbio, tempo e notícias.'],
      ['trancista', 'Tranças', 'Senta-te e sai de penteado novo.'], ['barbeiro', 'Barbeiro de rua', 'Um corte custa 800 Kz e dá banga dez minutos.'], ['damas', 'Damas e dominó', 'Nas damas dá um palpite. No dominó, senta-te e joga.'], ['pescador', 'Pescadores', 'Pede a cana. De manhã cedo é que eles picam.'], ['lotador', 'Lotador', 'Chama quem vai para a rota e enche o candongueiro.'],
      ['pneus', 'Recauchutagem', 'Deixa o carro aqui. Por 1.000 Kz arranjam-no.'], ['quintal', 'Quintal', 'Quem ajuda na cozinha, janta.'], ['grelha', 'Grelha de rua', 'Peixe na brasa: comes e corres sem te cansar.'], ['lavador', 'Lavador de carros', 'Lavam-te o carro por 1.000 Kz. Ou lava tu.'], ['roboteiro', 'Roboteiro', 'Experimenta o carrinho: o segredo é o equilíbrio.'],
      ['fotografo', 'Sessão de fotografias', 'Três poses por 1.000 Kz. Ou pega na máquina e ganha.'], ['modelo', 'Fotografias com vista', 'Querem uma foto. Espera pela pose e dispara.'], ['esplanada', 'Esplanadas', 'Se há cadeira livre, senta-te. Paga uma rodada.'],
    ]) D(id, t, a, a, of(id));
    D('engraxar', 'Dar à escova', 'Escolhe a graxa certa. <b>A</b> ou <b>D</b> quando a letra chega ao aro.', 'Escolhe a graxa certa. Toca quando a letra chega ao aro.'); D('banga', 'Estás com banga', 'Durante dez minutos toda a gente te trata melhor.'); D('lavar', 'Lavar um carro', '<b>A</b> e <b>D</b> à vez para esfregar. <b>S</b> esconde o balde do fiscal.', 'Toca nos dois botões à vez. Esconde o balde do fiscal.');
    D('pesca', 'Pescar', 'Bóia ao fundo: <b>E</b>. Segura para enrolar, larga quando a linha estica.', 'Bóia ao fundo: Puxa. Segura para enrolar, larga quando a linha estica.'); D('domino', 'Dominó a pares', '<b>A</b> e <b>D</b> escolhem a pedra, <b>E</b> joga.', 'Escolhe a pedra e toca em Jogar.'); D('lota', 'Encher o táxi', 'Vai para a rota? <b>A</b> manda subir. Não vai? <b>D</b> avisa.', 'Vai para a rota? Manda subir. Não vai? Avisa.'); D('pilao', 'Pilar a dois', '<b>E</b> quando o teu pau cai no pilão.', 'Toca em Bater quando o teu pau cai no pilão.');
    D('sessao', 'Posar', '<b>A</b> e <b>D</b> mudam a pose, <b>E</b> fotografa.', 'Escolhe a pose e toca em Fotografar.'); D('fotografa', 'De olho na máquina', 'Barra no verde: <b>E</b>.', 'Barra no verde: Fotografar.'); D('rodada', 'À mesa', 'Fazem-te duas perguntas. Responde à vontade.');
    D('adoptar', 'Um cão só teu', '<b>E</b> faz-lhe festas. Se ainda não tens cão, passa a ser teu.', 'Toca em Festas. Se ainda não tens cão, passa a ser teu.'); D('cao', 'O teu cão', '<b>I</b> chama o cão; segura <b>I</b> para as ordens.', '<b>Cão</b> chama-o; segura para as ordens.', () => !!g.vida.caes.meu);
    D('pelada', 'Pelada do bairro', 'Corre para a bola. Devagar levas, a correr rematas.', 'Corre para a bola. Devagar levas, a correr rematas.');
    D('favor', 'Alguém precisa de ajuda', 'Alguém pede ajuda: procura o <b>?</b> no mapa.', 'Alguém pede ajuda: procura o ? no mapa.');
    n.dica({ id: 'testemunha', titulo: 'Há uma testemunha', txt: 'Estão a ligar à polícia! <b>E</b> pede para desligar.', toque: 'Estão a ligar à polícia! Chega perto e pede para desligar.', grupo: 'Gente da rua' });
  }
  // ---------- Para os outros módulos ----------
  grupo(o) { return this.mult.grupo(o); }
  fala(e) { return this.conv.fala(e); }
  // O que se escolheu dizer também se vê no corpo de quem joga
  responde(t) { return gesticula(this.g, ...modoDe(t)); }
  foto(e) { return this.mom.foto(e); }
  dancaCom(e) { return this.mom.dancaCom(e); }
  briga(e) { return this.mom.briga(e); }
  // Quem está por perto vira-se para ver
  olham(e) { this.reac.assiste(e.pos.x, e.pos.z, 3, e, POSE.olha); }
  // Dia da semana: 0 domingo … 6 sábado (o jogo começa numa sexta-feira)
  dia() { const C = this.g.comum; return C?.on ? C.semana : this.d % 7; }
  // Quanto vale hoje uma nota estrangeira na rua
  cambio() { return Math.round(1000 * (1 + 0.08 * sin(this.d * 2.4 + 1.3))); }
  musicaPerto(p, r = 16) { const g = this.g; if (g.vida.festa > 0.3) return true; if (g.n.m.musica?.perto?.(p, r)) return true; return !!this.cenas?.som?.(p, r); }
  // Espera que uma condição se cumpra; f recebe o tempo de cada passo e devolve verdadeiro quando acaba
  cada(f) { return new Promise(ok => this.passos.push({ f, ok })); }
  // ---------- O que cada ofício tem para oferecer ----------
  servicos(e, p) {
    const g = this.g, n = g.n, C = this.conv, o = [], item = g.vida.produto(e); if (item && VENDA[item]) { const [nome, preco] = VENDA[item], v = n.preco('rua', p.preco || preco); o.push({ t: `Comprar ${nome.toLowerCase()} · ${fmtKz(v)}`, ok: n.tem(v), v: S => C.compra(S, item, v) }); /* em dia de saldos o preço já vem feito */ if (g.mundo.precos === 1) o.push({ t: 'Regatear o preço', v: S => C.regateia(S, item) }); }
    if (p.oficio === 'kinguila') o.push({ t: 'Quanto é que está o câmbio?', v: S => C.cambio(S) }, { t: 'Pagar por novidades · 300 Kz', ok: n.tem(300), v: S => this.pista(S) }); if (p.oficio === 'estudante') o.push({ t: 'Ajudar a estudar para a prova', v: S => C.prova(S) });
    const extra = e.serve?.(e, p); if (extra) o.push(...extra); return o;
  }
  // A kínguila sabe de tudo: onde está o búzio mais perto
  pista(S) {
    const g = this.g, m = g.missions, P = g.player.pos; if (!g.n.paga(300)) return; let b = null, d = 1e9; m.shells.forEach((s, i) => { if (m.found.has(i)) return; const l = s.position.distanceTo(P); if (l < d) { d = l; b = s; } }); this.pes.muda(S.e, 0.1); if (b) { g.userGoal(b.position.x, b.position.z); S.txt = 'Há um búzio por ali. Já te marquei no mapa.'; } else S.txt = this.conv.af('Já apanhaste os búzios todos, {mana|mano}!', S.e);
  }
  // ---------- Quem está à frente do jogador para falar ----------
  escuta() {
    const g = this.g, n = g.n, J = g.player, P = J.pos; this.alvo = null; if (n.act || !n.livre({ sala: true }) || J.swim || g.time < (J.ocupado || 0) || J.arma && g.input.aim) return; let m = 2.05, o = null; const L = g.peds.emRedor(P.x, P.z, 2.6, this.W), s = sin(J.yaw), c = cos(J.yaw); for (const e of L) if (this.falavel(e)) { const x = e.pos.x - P.x, z = e.pos.z - P.z, d = hypot(x, z), f = (x * s + z * c) / (d || 1), k = d - f * 0.55 + (e.st === 'walk' && !e.lider ? 0.25 : 0) - (e.favor ? 0.6 : 0); if (abs(e.pos.y - P.y) < 1.3 && (f > -0.2 || d < 0.9) && k < m) { m = k; o = e; } }
    if (!o) return; this.alvo = o; /* o aviso de conversa não salta a cada pessoa por quem se passa a andar: só quando se abranda */ if (this.g.player.speed > 1.8) this.tAnda = this.g.time; if (!o.favor && this.g.time - (this.tAnda ?? -9) < 0.45) return; const p = o.pes, t = p ? this.pes.chama(p) : this.pes.chama(this.pes.de(o)); if (n.accao('falar', o.favor ? `${o.favor.aviso || 'Ajudar'} · ${t}` : `Falar com ${t}`, { d: hypot(o.pos.x - P.x, o.pos.z - P.z) + 0.8 })) this.conv.fala(o);
  }
  falavel(e) { return !e.gone && !e.gr && !(e.keep && !e.meu) && !e.friend && (e.st === 'walk' || e.st === 'idle') && !e.ia && !(e.officer && (e.st !== 'idle' || this.g.police.level)) && !e.mudo && e !== this.conv.com; }
  // ---------- A rua fala sozinha: conhecidos que cumprimentam, rodas que conversam ----------
  conhecidos() {
    const g = this.g, J = g.player, P = J.pos, T = g.time; if (J.car && J.speed > 5) return; for (const e of g.peds.emRedor(P.x, P.z, 6.5, this.W)) { const p = e.pes; if (this.banga > T && !J.car && T > (this.tbr || 0) && !e.roda && !e.senta && this.falavel(e) && !(p?.rel < -0.4) && Math.random() < 0.2) { this.tbr = T + rnd(22, 45); e.fita = P; g.n.daqui(3, () => { if (e.fita === P) e.fita = null; }); g.vida.fala.solta(e, this.conv.linha(F.REAGE.brilho, e), 2.8); return; } if (!p || e.abre1 || abs(p.rel) < 0.8 || T - (p.passou ?? -99) < 90 || !this.falavel(e) || e.lider || T - (e.falou ?? -99) < 25) continue; p.passou = T; if (p.rel > 0) { e.fita = P; if ((!e.cesto || e.semCesto) && !e.senta) { if (e.st === 'walk') { e.st = 'idle'; e.t = 0; e.wt = 2; } e.gesto(POSE.acena, 1.9); } else if (e.st === 'idle') g.n.daqui(3, () => { if (e.fita === P) e.fita = null; }); g.vida.fala.solta(e, this.conv.linha(F.PASSA.bom, e), 2.8); } else { g.vida.fala.solta(e, this.conv.linha(F.PASSA.mau, e), 2.8); if (e.st === 'walk' && !e.cruz && e.L) { e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; } } return; }
  }
  // ---------- De que se fala: o que se passa na cidade, o que o jogador anda a fazer, a hora, o tempo e o sítio ----------
  // O que se passa agora: o nome da lista (F.AGORA) e, se se passar num sítio, o acontecimento
  agora() {
    const g = this.g, C = g.comum, P = g.focus, c = g.n.m.civica; if (g.time - (this.tAg ?? -9) < 2) return this.ag; this.tAg = g.time; const L = this.ag = []; if (C?.on) { for (const e of C.vivos()) if (e.k !== 'apagao' && F.AGORA[e.k]) L.push({ k: e.k, e }); for (const k of daRegra(C.postas)) L.push({ k }); }
    if (g.n.m.apagao?.em?.(P.x, P.z)) L.push({ k: 'apagao' }); /* a campanha dura cinco dias: só de vez em quando se fala dela */ if (F.AGORA[c?.fase] && Math.random() < (c.fase === 'campanha' ? 0.15 : 0.5)) L.push({ k: c.fase }); return L;
  }
  // O que se vê o jogador fazer: os nomes das listas (F.VEJO)
  vejo() {
    const g = this.g, n = g.n, J = g.player, P = J.pos, v = J.car, L = []; if (v?.boat || n.dentro) return L; if (g.police.level > 0) L.push('procurado');
    if (v) { if (v.assento) { if (!v.S.pedal) L.push('mota'); } else { if (v.health < 60) L.push('chapa'); else if (LUXO.has(v.kind)) L.push('luxo'); if (v.S.capota && v.asp?.capAlvo) L.push('capota'); } if (n.m.musica?.modo === 'radio') L.push('musica'); }
    else { if (J.arma) L.push('arma'); if (J.speed > 4.6) L.push('corre'); if (n.m.perfil?.molhado > 0.62 && g.sky.rain < 0.15) L.push('molhado'); if (J.health < 40) L.push('ferido'); if (J.danca) L.push('danca'); const d = g.vida.caes?.meu; if (d && !d.dentro && hypot(d.pos.x - P.x, d.pos.z - P.z) < 7) L.push('cao'); if (g.time - (this.tQuieto ?? g.time) > 50) L.push('parado'); }
    let k = 0; for (const a of g.rede.amigos.values()) if (a.e && hypot(a.pos.x - P.x, a.pos.z - P.z) < 9) k++; if (k > 1) L.push('malta'); return L;
  }
  // O tempo que faz e a hora: a lista certa, ou nada se não houver o que dizer
  ceu() { const S = this.g.sky, h = S.hour, T = F.TEMPO; return S.rain > 0.3 ? T.chuva : S.wet > 0.4 ? T.poca : S.weather === 'cacimbo' ? T.cacimbo : S.weather === 'nublado' && h > 6 && h < 18.5 ? T.nublado : S.weather === 'limpo' && h > 11 && h < 15 ? T.sol : null; }
  horas() { const h = this.g.sky.hour; return h < 5 ? 'madrugada' : h < 11 ? 'manha' : h < 14.5 ? 'meio' : h < 18.6 ? 'tarde' : 'noite'; }
  // Põe o sítio no texto: <em>, <Em> e <para>
  onde(t, e) { if (!t.includes('<')) return t; const q = e && e.x !== null ? this.g.rede.lugar(e.x, e.z) : '', em = q ? com('em', q) : 'aqui na rua'; return t.replace('<em>', em).replace('<Em>', em[0].toUpperCase() + em.slice(1)).replace('<para>', q ? com('para', q) : 'para a rua'); }
  // O que diz alguém que passa. Primeiro o que está a ver, depois o que se passa na cidade, e por fim a conversa do dia
  solta(e) {
    const g = this.g, P = g.player.pos, h = g.sky.hour, T = g.time, r = Math.random, diz = L => this.conv.linha(L, e), V = this.vejo(); if (V.length && T - (this.tVe ?? -99) > 24 && r() < 0.6) { this.tVe = T; if (e.st === 'idle' && !e.fita) { e.fita = P; g.n.daqui(3, () => { if (e.fita === P) e.fita = null; }); } return diz(F.VEJO[pick(V)]); }
    const A = this.agora(); if (A.length && r() < 0.42) { const a = pick(A); return this.onde(diz(F.AGORA[a.k]), a.e); } const C = this.ceu(); if (C === F.TEMPO.chuva && r() < 0.6) return diz(C);
    const q = F.SOLTAS[e.idade] || F.SOLTAS.adulto, t = tipoZona(P.x, P.z), s = F.SITIO_SOLTAS[t] || F.SITIO_SOLTAS.bairro, /* reuniões, carimbos e torneiras são conversa de dia */ L = h > 6.5 && h < 19.5 || t === 'mar' || t === 'ermo' ? [q, q, q, s, s] : [q, q], k = h > 20 || h < 4 ? F.SOLTAS.noite : h > 5 && h < 9.5 ? F.HORAS_SOLTAS.manha : h > 16.4 && h < 19.5 ? F.HORAS_SOLTAS.fim : null, z = F.ZONAS[zona(P.x, P.z)?.[0]]; if (k) L.push(k, k); if (C) L.push(C); if (z) L.push(z); return diz(pick(L));
  }
  // De que conversa uma roda: [conversas, acontecimento]
  par(R) {
    if (R.falas || R.tipo === 'zanga') return [R.falas || F.ZANGA]; const g = this.g, P = g.player.pos, h = g.sky.hour, D = F.PARES_DE, r = Math.random, A = this.agora().map(a => [D[a.k === 'chuva' ? 'kumbu' : MODO.has(a.k) ? 'modo' : a.k], a.e]).filter(a => a[0]); if (A.length && r() < 0.4) return pick(A);
    const L = [g.sky.rain > 0.3 && D.chuva, h > 5 && h < 10 && D.manha, (h > 19.5 || h < 4) && D.noite, D[tipoZona(P.x, P.z)]].filter(Boolean); return [L.length && r() < 0.4 ? pick(L) : F.PARES];
  }
  // Pequenos diálogos nas rodas: uma frase de cada vez, por quem está a falar
  rodas(dt) {
    const g = this.g; if (this.dial) { const D = this.dial; D.t -= dt; if (D.R.fim || D.R.g.length < 2) { this.dial = null; return; } if (D.t < 0) { const t = D.L[D.i], e = D.R.g[D.i % D.R.g.length]; if (!t || !e || e.dc > 20 || g.n.falando) { this.dial = null; this.tb = rnd(5, 11); return; } const seg = tempo(g, t, 1, 2) * 0.85; g.vida.fala.solta(e, this.conv.af(t, e), seg); D.R.vez = D.i % D.R.g.length; D.R.tv = seg + 0.4; for (const q of D.R.g) if (!(q.cesto && !q.semCesto) && !q.senta && !q.fixo) q.gesto(q === e ? D.pose : D.i && Math.random() < 0.3 && D.pose !== POSE.discute ? POSE.ri : POSE.olha, seg + 0.5); D.i++; D.t = seg * 0.92; } return; }
    this.tb -= dt; if (this.tb > 0 || g.n.falando) return; this.tb = 1.5; const P = g.player.pos; let R = null, m = 11; for (const r of g.peds.rd) { if (r.fim || r.g.length < 2 || r.mudo) continue; const e = r.g[0], d = hypot(e.pos.x - P.x, e.pos.z - P.z); if (d < m && r !== this.ultR) { m = d; R = r; } } if (!R) { this.ultR = null; return; } this.ultR = R; const [L, ev] = this.par(R); this.dial = { R, L: F.tira(L).map(t => this.onde(t, ev)), i: 0, t: 0, pose: R.tipo === 'zanga' ? POSE.discute : POSE.conversa };
  }
  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, h = g.sky.hour, J = g.player; if (h < this.h0 - 12) this.d++; this.h0 = h; if (J.car || J.speed > 0.5 || g.n.act || g.n.falando || g.n.dentro || J.preso) this.tQuieto = g.time; for (const p of [...this.passos]) { let r; try { r = p.f(dt); } catch (e) { g.n.erro('gente', e); r = 'erro'; } if (r) { this.passos.splice(this.passos.indexOf(p), 1); p.ok(r); } }
    this.cenas.update(dt); this.favores.update(dt); this.andantes.update(dt); this.escola.update(dt); this.mercado.update(dt); this.mult.update(dt); this.reac.update(dt); this.conv.update(dt); this.escuta(); if (!g.n.dentro) this.rodas(dt); this.tp -= dt; if (this.tp < 0) { this.tp = 0.35; this.conhecidos(); this.pes.update(); }
  }
  antes() { this.favores.antes(); }
  depois(dt) { this.olho.depois(dt); }
  guarda() { return { d: this.d % 700, p: this.pes.guarda(), c: this.g.vida.caes.guarda() }; }
  carrega(o) { this.d = Number.isFinite(o?.d) ? o.d | 0 : 5; this.h0 = null; this.pes.carrega(o?.p); this.g.vida.caes.carrega(o?.c); this.feitos.length = 0; }
}
