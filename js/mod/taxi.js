// Táxis. No telemóvel há duas aplicações (os nomes estão em marcas.js, APPS): escolhe-se o destino e o carro, vê-se quem vem e
// entra-se quando ele encosta. Na rua assobia-se ao táxi azul e branco e regateia-se. Na paragem apanha-se o candongueiro.
// Vai-se lá dentro até ao fim: a rua passa, o mapa mostra o caminho, conversa-se com quem conduz. Quem tem pressa salta a viagem.
import { el } from '../nucleo.js';
import { APPS } from '../marcas.js';
import { PLACES } from '../city.js';
import { LISTA as CASAS } from './casas.js';
import { em24, escala, fundo } from '../telefone/aspecto.js';
import { retrato } from '../civica/boletim.js';
import { gesto } from '../gente/gestos.js';
import { Corrida, minutos } from '../veiculos/corrida.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, abs, max, round } = Math, longe = d => (d < 950 ? `${max(1, round(d / 10)) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`), a50 = v => round(v / 50) * 50;

const CARRO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 20'%3E%3Cpath d='M2 14.500V10.800c0-1 .6-1.700 1.600-1.900l5-.9 4.800-4.400c.9-.8 2-1.200 3.200-1.200h7.200c1.300 0 2.500.5 3.400 1.400L31 7.600l4.700 1c1.400.3 2.300 1.500 2.300 2.900v3c0 .8-.6 1.400-1.400 1.400H3.400C2.600 15.900 2 15.300 2 14.500z' fill='%23f7f1e3'/%3E%3Cpath d='M11.500 8l3.300-3c.6-.5 1.300-.8 2.100-.8h1.900V8zM20.800 8V4.200h2.600c.8 0 1.600.3 2.200.9L28.400 8z' fill='%230e1c26'/%3E%3Cg fill='%230e1c26' stroke='%23f7f1e3' stroke-width='1.500'%3E%3Ccircle cx='10.500' cy='15.400' r='3'/%3E%3Ccircle cx='29.500' cy='15.400' r='3'/%3E%3C/g%3E%3C/svg%3E")`;
const CSS = `
#corrida{position:absolute;right:20px;bottom:18px;width:336px;padding:10px 14px 11px;border-radius:14px;background:rgba(14,28,38,.93);text-shadow:none;font:600 15.5px/1.2 var(--ui);box-shadow:0 4px 18px rgba(0,0,0,.3)}
#corrida .cab{display:flex;align-items:center;gap:9px}#corrida .cab b{flex:none;padding:3px 9px 4px;border-radius:7px;font:400 16px/1 var(--sign);background:var(--ca);color:var(--ct)}#corrida .cab span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px;font-weight:700}#corrida .cab em{font-style:normal;font-weight:700;color:#ffc9a6;white-space:nowrap}
#corrida .via{position:relative;height:19px;margin:7px 12px 5px}#corrida .via::before{content:"";position:absolute;left:0;right:0;top:12px;height:4px;border-radius:2px;background:rgba(247,241,227,.24)}#corrida .via i{position:absolute;left:0;top:12px;height:4px;border-radius:2px;background:var(--ca)}#corrida .via u{position:absolute;top:0;width:34px;height:17px;margin-left:-17px;background:${CARRO} center/contain no-repeat;transition:left .3s linear}
#corrida .via::after{content:"";position:absolute;right:-8px;top:6px;width:9px;height:9px;border-radius:50%;border:4px solid var(--ca);background:var(--ink)}
#corrida .pe{display:flex;justify-content:space-between;align-items:baseline;gap:10px}#corrida .pe span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}#corrida .pe small{flex:none;font-size:13.5px;opacity:.86;white-space:nowrap}#corrida kbd{font:800 12.5px/1.25 var(--ui);background:var(--salt);color:var(--ink);border-radius:3px;padding:0 5px;margin:0 3px 0 8px}
.toque #corrida{left:calc(10px + var(--sl));right:auto;bottom:calc(9px + var(--sb));width:min(36vw,272px);padding:6px 11px 7px;border-radius:12px;font-size:13px;background:rgba(14,28,38,.72);box-shadow:none}.toque #corrida .cab b{font-size:13px;padding:2px 7px 3px}.toque #corrida .cab span{font-size:15px}.toque #corrida .via{height:16px;margin:3px 12px 2px}.toque #corrida small{display:none}.esquerdino .toque #corrida{left:auto;right:calc(10px + var(--sr))}
.conversa.toque #corrida{display:none}.menu.toque #corrida,.cena #corrida{visibility:hidden}
.fone .tx{display:flex;align-items:center;gap:12px;margin:2px 0 10px;padding:12px 15px;border-radius:16px;background:var(--ca);color:var(--ct);text-shadow:none}.fone .tx strong{display:block;font:400 25px/1 var(--sign)}.fone .tx span{font:600 15px/1.2 var(--ui);opacity:.85}
.fone .quem{display:grid;grid-template-columns:88px 1fr;gap:4px 13px;align-items:center;margin:2px 0 10px;padding:11px;border-radius:16px;background:rgba(247,241,227,.08)}.fone .quem canvas{width:88px;height:88px;border-radius:50%;background:var(--ca);grid-row:span 3}.fone .quem strong{font:800 21px/1.05 var(--ui)}.fone .quem strong em{font-style:normal;font-size:16px;font-weight:700;color:#ffd08a;margin-left:7px}.fone .quem span{font:600 15.5px/1.2 var(--ui)}.fone .quem .mat{justify-self:start;padding:1px 8px;border-radius:4px;background:#f3f3ef;color:#16181b;font:800 15px/1.4 var(--ui);text-shadow:none}
.fone .estado{margin:0 0 8px;font:800 22px/1.15 var(--ui)}.fone .estado small{display:block;font:600 16px/1.25 var(--ui);opacity:.82;font-variant-numeric:tabular-nums}.fone .recado-tx{margin:0 0 8px;padding:9px 13px;border-radius:14px 14px 14px 5px;background:#223c49;font:500 16px/1.25 var(--ui)}.fone .nota-tx{margin:0 0 9px;padding:9px 13px;border-radius:12px;background:rgba(255,160,90,.18);font:600 15.5px/1.25 var(--ui)}`;

// Ícones das aplicações, na grelha de 24
const ICONE = {
  bazei: em24((c, t) => { fundo(c, t, '#f7d33d', '#e3a90c'); escala(c, t); c.strokeStyle = '#14161a'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(4.5, 15.500); c.lineTo(17.5, 15.500); c.moveTo(13, 10.200); c.lineTo(18.700, 15.500); c.lineTo(13, 20.800); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(5, 9.500); c.lineTo(11, 9.500); c.moveTo(8, 5); c.lineTo(15.5, 5); c.stroke(); }),
  vemso: em24((c, t) => { fundo(c, t, '#28b89b', '#0f7a68'); escala(c, t); c.fillStyle = '#f6f4ec'; c.beginPath(); c.arc(12, 10, 6.4, Math.PI * 0.86, Math.PI * 2.14); c.lineTo(12, 21.500); c.fill(); c.strokeStyle = '#0f7a68'; c.lineWidth = 2.1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(9.2, 10.200); c.lineTo(11.300, 12.300); c.lineTo(15, 8); c.stroke(); }),
};

export default class Taxi {
  constructor(g) {
    this.g = g; const n = g.n, vida = g.vida; this.c = null; this.esc = {}; this.ult = []; this.feitas = 0; this.lin = []; this.tl = 0; this.tr = 0; this.tx = null; this.tf = 0; n.estilo('taxi', CSS);
    let k = 7; for (const id in APPS) { const A = APPS[id]; n.app({ id, nome: A.nome, cor: A.cor, letra: A.nome[0], ordem: k++, icone: ICONE[id], abre: (c, h) => this.tela(id, c, h), conta: () => (this.c?.app === id ? 1 : 0) }); }
    // O candongueiro escolhe-se no painel da paragem (vida.js); daí para a frente vem um a sério
    if (vida) { const vai = vida.vai.bind(vida); vida.vai = (o, modo) => (modo === 'candongueiro' ? this.colectivo(o, vai) : vai(o, modo)); }
    const [a, b] = Object.values(APPS); n.dica({ id: 'taxi', grupo: 'Cidade', titulo: 'Ir de táxi', txt: `No telemóvel (<b>B</b>) tens a ${a.nome} e a ${b.nome}. Na rua, <b>E</b> chama um táxi azul e branco.`, toque: `No telemóvel tens a ${a.nome} e a ${b.nome}. Na rua também se chama um táxi.` });
    n.ouve('comeca', () => { this.limpa(); n.daqui(260, () => { if (!g.stats.tut?.taxi) n.ensina('taxi'); }); });
  }
  limpa() { const g = this.g, c = this.c; this.c = null; g.linha = null; this.tx = null; g.n.marca('tr:corrida'); g.n.marca('tr:destino'); if (c?.v && !c.v.removed) { c.v.chamado = null; if (c.v.leva === c) c.v.leva = null; if (c.r && c.v.driver === c.r.d) c.r.larga(); } this.fita(false); }

  // ---------- O que se pode pedir ----------
  // Porque é que agora não dá, ou nada. ja: já ao pé do carro
  impede(ja) {
    const g = this.g, n = g.n, p = g.player, F = g.focus; if (g.missions.run) return 'Tens uma missão a meio. Acaba-a primeiro.'; if (g.police.level) return 'Com a polícia atrás de ti? Nem pensar!'; if (n.act) return 'Acaba primeiro o que estás a fazer.'; if (ja) return ''; if (this.c && !this.c.acabou) return 'Já tens uma viagem pedida.';
    if (p.car && !p.alheio) return 'Sai primeiro do carro em que estás.'; if (p.alheio) return 'Já vais à boleia de alguém.'; if (p.swim) return 'Os carros não nadam. Sai da água.'; const E = g.traffic.roads.nearestEdge(F.x, F.z); if (!E || E.d > E.e.hw + 42) return 'Aqui não chega carro. Vai até uma rua.'; return '';
  }
  // Para onde: o que se marcou no mapa, a casa, a história, os últimos e os sítios da cidade, do mais perto para o mais longe
  destinos(P = this.g.focus) {
    const g = this.g, n = g.n, L = [], ja = new Set(), poe = (nome, x, z, o = {}) => { const d = hypot(x - P.x, z - P.z), k = `${round(x / 20)},${round(z / 20)}`; if (d < 90 || ja.has(k)) return; ja.add(k); L.push({ nome, x, z, d, ...o }); }, lug = (x, z) => g.rede?.lugar?.(x, z) || '';
    if (g.goalUser) poe('O ponto que marcaste', g.goalUser[0], g.goalUser[1], { sub: lug(...g.goalUser), voz: lug(...g.goalUser), g: 1 }); for (const id of n.m.casas?.minhas || []) { const F = n.m.casas.F[id]; if (F) poe('A tua casa', F.x, F.z, { sub: CASAS[id].nome, voz: CASAS[id].nome, g: 1 }); }
    const M = g.missions, cap = M.capitulo; if (cap && !M.run) poe(cap.t, cap.at[0], cap.at[1], { sub: M.rotulo(), voz: lug(cap.at[0], cap.at[1]), g: 1 }); for (const q of this.ult) poe(q.nome, q.x, q.z, { voz: q.voz, sub: 'Foste lá há pouco', g: 1 });
    for (const q of Object.entries(PLACES).filter(([k]) => k !== 'savana').map(([, p]) => p).sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))) poe(q.nome, q.x, q.z); return L;
  }
  // Com chuva e na hora de ponta as aplicações pedem mais
  get procura() { const g = this.g; return g.sky.rain > 0.35 || g.traffic.ponta ? 1.2 : 1; }
  preco(app, k, d) { const A = APPS[app]; return max(200, a50((A.base + d * A.km) * k * this.procura)); }
  // Há viagens ganhas na roleta por gastar? (só nas de carro, pedidas na aplicação)
  get gratis() { return (this.g.n.m.ofensiva?.bol | 0) > 0; }
  pede(app, q, cl) {
    const g = this.g, n = g.n, nao = this.impede(), preco = this.preco(app, cl.k, q.d); if (nao) return nao; if (g.player.money < preco && (cl.mota || !this.gratis)) return `São ${fmtKz(preco)}, e o bolso não chega.`; if (cl.mota) return this.mota(app, q, preco);
    this.c = new Corrida(this, { tipo: 'app', app, classe: cl, dest: q, preco }); this.fita(true); return '';
  }
  // Mota com piloto: vem a mais próxima e já sabe para onde é
  mota(app, q, preco) {
    const g = this.g, n = g.n, vida = g.vida, k = vida.pede?.(); if (!k) return 'Aqui não chega nenhum piloto. Tenta numa rua maior.'; const m = vida.motas.find(m => m.vem); if (m) m.dest = { p: q, nome: q.nome, preco, d: q.d }; n.m.telemovel.mensagem({ de: APPS[app].nome, id: 'app:' + app, cor: APPS[app].cor, txt: `Vem um piloto a caminho. ${q.nome}, ${fmtKz(preco)}. Paga-se ao subir.`, calado: true }); n.m.telemovel.fecha(); g.hud.toast('O piloto vem a caminho', 'bom'); return '';
  }
  // Táxi azul e branco: assobio, braço no ar, e ele encosta
  chama(v) {
    const g = this.g; g.audio.assobio?.(0.8); gesto(g, 'acena', { seg: 1.3, alvo: v.pos, anda: 1 }); g.vida.fala.diz(g.player, 'Táxi!', 1.5); const c = this.c = new Corrida(this, { tipo: 'taxi', v }); this.tx = null; if (c.st !== 'vem') { c.solta(); this.c = null; return; } this.fita(true);
  }
  colectivo(o, vai) {
    const g = this.g, P = PLACES[o.k], c = this.c; if (c && !c.dentro && !c.acabou) c.cancela(); if (this.impede() || !P) return vai(o, 'candongueiro'); g.resume(); g.audio.ui?.(1);
    this.c = new Corrida(this, { tipo: 'candongueiro', dest: { nome: o.nome, x: P.x, z: P.z, d: o.d }, preco: o.preco, falhou: () => vai(o, 'candongueiro') }); this.c.espT = 0; this.fita(true);
  }

  // ---------- Conversas de bordo ----------
  // Destino dito já lá dentro, ou trocado a meio
  escolhe(c) {
    const g = this.g, n = g.n, app = c.app, preco = q => (c.gratis ? 0 : app ? this.preco(app, c.classe.k, q.d) : a50(500 + q.d * 0.6)), vai = f => () => { n.fechaTudo(); g.resume(); f(); }; n.menu({ titulo: 'Para onde?', sub: c.gratis ? '' : c.st === 'escolhe' ? 'O preço ainda se conversa' : 'Acerta-se a diferença no fim', vivo: true, voltar: 'Ainda não sei', itens: () => this.destinos(c.v.pos).map(q => { const p = preco(q); return { nome: q.nome, desc: `${q.sub ? q.sub + ' · ' : ''}${longe(q.d)}`, valor: p ? fmtKz(p) : '', ok: g.player.money >= (app ? p : p * 0.8), faz: vai(() => (c.st === 'escolhe' ? c.combina(q, p) : c.st === 'vai' && c.destino(q, p))) }; }) });
  }
  fala(c) {
    const g = this.g, n = g.n, van = c.tipo === 'candongueiro', vai = f => () => { n.fechaTudo(); g.resume(); f(); }; if (c.st === 'escolhe') return this.escolhe(c); n.menu({
      titulo: van ? 'Falar com o cobrador' : `Falar com ${c.gente.nome}`, sub: c.carro, vivo: true, voltar: 'Deixar estar', itens: () => [
        !van && (c.anda > 0 ? { nome: 'Vai com calma', desc: 'Já chega de emoção', faz: vai(() => c.ritmo(-1)) } : { nome: 'Mais depressa, faz favor', desc: 'Carrega no pé, mas pára nos semáforos', faz: vai(() => c.ritmo(1)) }), { nome: 'Muda a música', desc: 'Passa para a estação seguinte', faz: vai(() => n.m.musica?.mudaEstacao?.(1)) }, !van && { nome: 'Mudar o destino', desc: 'Afinal vamos a outro sítio', faz: () => { n.daqui(0.02, () => this.escolhe(c)); } }, { nome: van ? 'Paragem! Fico aqui' : 'Pára aqui', desc: c.gratis ? 'Encosta e deixa-te sair' : c.paga ? 'Já está pago' : 'Pagas só o que andaste', faz: vai(() => c.para()) },
        { nome: 'Saltar a viagem', desc: 'Apareces já perto do destino', ok: c.r.falta > 95, faz: vai(() => c.salta()) }, !van && { nome: c.calado ? 'Podes falar' : 'Prefiro ir em silêncio', faz: vai(() => c.silencio()) }].filter(Boolean),
    });
  }

  // ---------- Telemóvel ----------
  tela(id, c, h) {
    const g = this.g, n = g.n, F = n.m.telemovel, A = APPS[id], C = this.c, E = this.esc[id] ||= {}; h.folha.style.setProperty('--ca', A.cor); h.folha.style.setProperty('--ct', A.tinta); this.aberta = { id, h };
    if (C && !C.acabou) { if (C.app === id) return this.telaViagem(c, h, C); c.append(this.topo(A), el('p', '', C.gratis ? `${C.nome} vem buscar-te.` : C.app ? `Já pediste um carro na ${APPS[C.app].nome}. Um de cada vez.` : 'Já tens uma viagem a decorrer.')); return; }
    if (this.nota) { c.append(el('p', 'nota-tx', this.nota)); this.nota = ''; }
    if (!E.q) { c.append(this.topo(A), el('h3', '', 'Para onde?')); let g0 = 1; for (const q of this.destinos()) { if (!q.g && g0) { g0 = 0; if (c.querySelector('.lin')) c.append(el('h3', '', 'Sítios da cidade')); } c.append(F.linha({ t: q.nome, d: q.sub, v: longe(q.d), classe: 'curto' }, () => { E.q = q; h.refaz(); h.corpo.scrollTop = 0; })); } return; }
    const q = E.q; c.append(this.topo(A, q.nome, `${q.sub && q.sub !== q.voz ? q.sub + ' · ' : ''}${longe(q.d)} · uns ${minutos(q.d * 1.35)}`)); if (this.procura > 1) c.append(el('p', 'nota-tx', g.sky.rain > 0.35 ? 'Está a chover: os preços subiram um pouco.' : 'Hora de ponta: os preços subiram um pouco.')); const nao = this.impede();
    for (const k of A.classes) { const p = this.preco(id, k.k, q.d), of = !k.mota && this.gratis, tem = of || g.player.money >= p; c.append(F.linha({ t: k.nome, d: tem ? k.desc : 'Não tens kumbu que chegue', v: of ? 'Oferta' : fmtKz(p) }, tem && !nao ? () => { const r = this.pede(id, q, k); if (r) this.nota = r; else E.q = null; if (h.corpo.isConnected) { h.refaz(); h.corpo.scrollTop = 0; } } : null)); }
    if (nao) c.append(el('p', 'nota-tx', nao)); c.append(F.linha({ t: 'Escolher outro sítio', classe: 'curto' }, () => { E.q = null; h.refaz(); }));
  }
  topo(A, t, s) { const d = el('div', 'tx'), x = el('div'); x.append(el('strong', '', t || A.lema), el('span', '', s || 'Diz para onde. O carro vem ter contigo.')); d.append(x); return d; }
  telaViagem(c, h, C) {
    const g = this.g, F = g.n.m.telemovel, G = C.gente, e = this.elE = el('p', 'estado'); this.pintaEstado(C); if (C.st === 'procura') { c.append(this.topo(C.app0, C.dest.nome, `${longe(C.dest.d)} · ${fmtKz(C.preco)}`), e, F.linha({ t: 'Cancelar o pedido', classe: 'curto' }, () => { C.cancela(); })); return; }
    const K = el('div', 'quem'), cv = el('canvas'), s = el('strong', '', G.nome); cv.width = cv.height = 176; retrato(g.n, G.look, G.v, cv, 176); s.append(el('em', '', `★ ${G.nota}`)); K.append(cv, s, el('span', '', C.carro), el('span', 'mat', C.v.matricula || '')); c.append(e, K); if (this.recado) c.append(el('p', 'recado-tx', this.recado)); const L = (t, d, f) => c.append(F.linha({ t, d, classe: 'curto' }, f));
    if (C.dentro) { L('Mudar o destino', 'Acerta-se a diferença no fim', () => { F.fecha(); this.escolhe(C); }); L('Pára aqui', 'Pagas só o que andaste', () => { F.fecha(); C.para(); }); L('Saltar a viagem', 'Apareces já perto do destino', () => { F.fecha(); C.salta(); }); return; }
    if (C.st === 'espera') L('Já vou', 'Fecha o telemóvel e entra no carro', () => F.fecha()); L(`Ligar a ${G.nome}`, 'Pergunta onde vem', () => { const d = C.r?.falta || 0; this.recado = C.st === 'espera' ? 'Estou cá fora, com os quatro piscas.' : C.r?.preso > 4 ? 'Estou no trânsito, mas já te vejo no mapa.' : d < 90 ? 'Já estou na tua rua. Levanta o braço!' : ['Estou a chegar. É só dar a volta.', 'Já saí. Dois semáforos e estou aí.', 'Vou a caminho. Não aceites outra boleia!'][(Math.random() * 3) | 0]; g.audio.tone?.(520, 700, 0.08, 0.1, 'sine'); h.refaz(); }); L('Cancelar a viagem', '', () => C.cancela());
  }
  pintaEstado(C) { const e = this.elE; if (!e) return; const m = C.r?.falta || 0, [t, s] = { procura: ['À procura de motorista…', 'Costuma ser rápido'], vem: [`${C.gente?.nome} vem a caminho`, `${longe(m)} · ${minutos(m)}`], espera: [`${C.gente?.nome} chegou`, 'Quatro piscas ligados, ao pé de ti'], senta: ['Boa viagem', C.dest?.nome], vai: ['A caminho', `${C.dest?.nome} · faltam ${minutos(m)}`], chega: ['Chegaste', C.dest?.nome], saiu: ['Chegaste', C.dest?.nome] }[C.st] || ['', '']; e.textContent = t; e.append(el('small', '', s)); }

  // ---------- Fita da viagem ----------
  fita(on) {
    if (!this.f) { if (!on) return; const f = this.f = el('div'), k = el('p', 'cab'), v = el('div', 'via'), p = el('p', 'pe'); f.id = 'corrida'; this.fa = el('b'); this.fn = el('span'); this.fp = el('em'); this.fi = el('i'); this.fu = el('u'); this.fd = el('span'); this.fk = el('small'); k.append(this.fa, this.fn, this.fp); v.append(this.fi, this.fu); p.append(this.fd, this.fk); f.append(k, v, p); document.querySelector('#hud').append(f); } this.f.hidden = !on; document.body.classList.toggle('fita', !!on); if (on) this.pinta();
  }
  pinta() {
    const c = this.c, g = this.g; if (!c || !this.f) return; const A = c.app0 || (c.tipo === 'taxi' ? { cor: '#2f6fd0', tinta: '#fff' } : { cor: '#3a8fd6', tinta: '#fff' }), r = c.r, m = r?.falta || 0, poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, sem = c.tipo === 'candongueiro' ? 'O candongueiro' : c.gente?.nome || 'O motorista'; let t = '', b = '', q = 0, p = '';
    if (c.st === 'procura') { t = 'À procura de carro…'; b = c.dest?.nome || ''; } else if (c.st === 'vem') { c.v0 = max(c.v0 || 60, m); t = `${sem} vem a caminho`; b = c.tipo === 'app' ? `${c.carro} · ${c.v.matricula || ''}` : c.dest ? c.dest.nome : 'Encosta já'; q = 1 - m / c.v0; p = c.tipo === 'taxi' ? '' : minutos(m); } else if (c.st === 'espera') { t = c.tipo === 'app' ? `${sem} chegou` : 'Podes entrar'; b = c.tipo === 'app' ? `${c.carro} · ${c.v.matricula || ''}` : c.dest?.nome || 'Diz-se o destino lá dentro'; q = 1; } else if (c.st === 'escolhe') { t = 'Para onde?'; b = c.gente.nome; } else { t = c.dest?.nome || c.nome; p = c.preco ? fmtKz(c.st === 'chega' || c.st === 'saiu' ? c.dv ?? c.preco : c.preco) : ''; q = c.st === 'vai' ? 1 - m / c.d0 : c.st === 'senta' ? 0 : 1; b = c.st === 'vai' ? `${longe(m)} · ${minutos(m)}` : c.st === 'senta' ? c.carro : 'Chegaste'; }
    this.f.style.setProperty('--ca', A.cor); this.f.style.setProperty('--ct', A.tinta); poe(this.fa, c.nome); poe(this.fn, t); poe(this.fp, p); poe(this.fd, b); q = clamp(q, 0, 1) * 100; this.fi.style.width = this.fu.style.left = q.toFixed(1) + '%'; this.fu.hidden = c.st === 'procura' || c.st === 'escolhe';
    const K = c.st === 'vai' ? [['KeyE', 'Saltar'], ['KeyT', 'Falar'], ['KeyF', 'Parar']] : c.st === 'escolhe' ? [['KeyE', 'Escolher'], ['KeyF', 'Sair']] : c.st === 'espera' && c.v.pos.distanceTo(g.focus) < 5 ? [['KeyF', 'Entrar']] : [], ch = c.st + K.length + (g.input.cm?.mudou ? 1 : 0); if (this.kk !== ch) { this.kk = ch; this.fk.textContent = ''; for (const [k, n] of K) this.fk.append(el('kbd', '', g.input.cm?.diz?.(k) || k.slice(3)), n); }
  }
  // A viagem mudou de fase
  mudou(c) {
    if (c !== this.c) return; const g = this.g, n = g.n; this.recado = ''; if (c.st === 'vem') { const v = c.v; n.marca('tr:corrida', { get x() { return v.pos.x; }, get z() { return v.pos.z; }, letra: 'V', cor: c.app0?.cor || '#2f6fd0', nome: c.nome, simb: 'carro' }); }
    if (c.st === 'fim') { this.c = null; this.fita(false); if (c.aviso) { if (c.recado) c.recado(c.aviso); else if (c.app) { const A = c.app0; this.nota = c.aviso; if (this.aberta?.id !== c.app || !this.aberta.h.corpo.isConnected) n.m.telemovel?.mensagem({ de: A.nome, id: 'app:' + c.app, cor: A.cor, txt: c.aviso }); } else if (!c.dentro) g.hud.toast(c.aviso, 'alerta'); } } else if (c.st === 'saiu') this.fita(false); else this.pinta(); const h = this.aberta?.h; if (h?.corpo.isConnected && this.aberta.id && (c.app === this.aberta.id || c.st === 'fim')) h.refaz();
  }
  linha(c) { this.lin = c.r.linha(); this.tl = 0.25; this.g.linha = () => this.lin; }
  // Acabou bem: fica na lista dos últimos e, nas aplicações, dão-se estrelas a quem conduziu
  feita(c) {
    const g = this.g, n = g.n, q = c.dest; this.feitas++; if (q && !c.meio) { this.ult = [{ nome: q.nome, voz: q.voz, x: round(q.x), z: round(q.z) }, ...this.ult.filter(o => hypot(o.x - q.x, o.z - q.z) > 30)].slice(0, 3); } if (c.feita) return c.feita(); if (!c.app) return; if (!n.m.telemovel) return; const A = c.app0, G = c.gente, ela = G.ela;
    n.daqui(5, () => n.m.telemovel.mensagem({ de: A.nome, id: 'app:' + c.app, cor: A.cor, calado: true, txt: `Viagem feita: ${q.nome}, ${c.oferta ? 'paga pela roleta' : fmtKz(c.dv ?? c.preco)}. Como correu com ${ela ? 'a' : 'o'} ${G.nome}?`, opcoes: [{ t: '★★★★★', v: 5 }, { t: '★★★★★ e gorjeta', v: 6, preco: 200 }, { t: '★★★', v: 3 }, { t: '★', v: 1 }], faz: v => v === 6 ? `${G.nome} agradece a gorjeta.` : v === 5 ? `${G.nome} agradece. Contigo no banco de trás, ${ela ? 'ela' : 'ele'} também dava cinco.` : v === 3 ? 'Agradecemos a opinião. Vamos falar dos atalhos.' : 'Lamentamos. Para a próxima vai outra pessoa.' }));
  }

  // ---------- Ciclo ----------
  // Um táxi livre a passar perto
  rua(dt) {
    const g = this.g, n = g.n, P = g.player.pos; if ((this.tr -= dt) < 0) { this.tr = 0.3; this.tx = null; if (!this.c && !g.police.level && !g.missions.run && !n.act && n.livre({ sala: false })) { let m = 32; for (const v of g.vehicles) { const a = v.ai; if (v.kind !== 'taxi' || !a || v.driver !== a || a.mode !== 'traffic' || v.keep || v.ocupado || v.dead || v.remoto || a.foge || a.medo > g.time) continue; const dx = P.x - v.pos.x, dz = P.z - v.pos.z, d = hypot(dx, dz); if (d > m || abs(v.pos.y - P.y) > 4 || dx * v.fwd.x + dz * v.fwd.z < -7) continue; m = d; this.tx = v; } } }
    const v = this.tx; if (v && !v.removed && !v.keep && n.accao('taxi:rua', 'Chamar o táxi', { d: 5 })) this.chama(v);
  }
  update(dt) {
    const g = this.g, n = g.n, I = g.input, c = this.c; if (!c) { this.rua(dt); return; } c.update(dt); if (this.c !== c) return; if (c.st === 'vai' || c.st === 'escolhe') {
      const vai = c.st === 'vai', podeS = vai && c.r.falta > 95 && !c.pede; if (I.touch.on) { if (vai ? podeS && n.accao('tr:salta', 'Saltar a viagem', { d: 0, sempre: true }) : n.accao('tr:onde', 'Dizer para onde', { d: 0, sempre: true })) vai ? c.salta() : this.escolhe(c); if (vai && n.accao('tr:fala', c.tipo === 'candongueiro' ? 'Falar com o cobrador' : 'Falar com quem conduz', { d: 0, tecla: 'T', sempre: true })) this.fala(c); }
      else if (n.livre({ carro: true })) { if (I.hit.KeyE) { I.hit.KeyE = 0; vai ? c.salta() : this.escolhe(c); } else if (I.hit.KeyT) { I.hit.KeyT = 0; this.fala(c); } }
    }
    if (c.st === 'vai' && (this.tl -= dt) < 0) { this.tl = 0.25; this.lin = c.r.linha(); } if ((this.tf -= dt) < 0) { this.tf = 0.22; this.pinta(); if (this.aberta?.id === c.app && this.elE?.isConnected) this.pintaEstado(c); }
  }
  guarda() { return { u: this.ult, n: this.feitas }; }
  carrega(o) { this.ult = (Array.isArray(o?.u) ? o.u : []).filter(q => typeof q?.nome === 'string' && Number.isFinite(q.x) && Number.isFinite(q.z)).slice(0, 3).map(q => ({ nome: q.nome.slice(0, 60), voz: typeof q.voz === 'string' ? q.voz.slice(0, 60) : undefined, x: q.x, z: q.z })); this.feitas = clamp(o?.n | 0, 0, 1e6); }
}
