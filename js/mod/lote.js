// Construir a própria casa: três terrenos à venda, cinco fases e três maneiras de fazer cada uma (com as mãos, com pedreiros ou com a malta).
// Vê-se crescer da rua. O desenho está em js/casas/obra_fases.js; o trabalho feito por quem joga, em js/casas/obra_passos.js.
// n.m.lote: S (a obra: { id, f, p, mat, modo, tel, cor, luz, papel, outro, pede, fez, gasto }), T[id] (os terrenos), poeMaterial(), menu(), sitio
import { CORES_CASA, FASES, LOTES, Terreno, kzFase } from '../casas/obra_fases.js';
import { LUZ, MESTRE, missaoDaChave, missaoDaFase, noPosto, postos } from '../casas/obra_passos.js';
import { POSE } from '../gente/poses.js';
import { clamp, fmtKz } from '../util.js';
const { sin, cos, min, max, round, floor, hypot, random } = Math, pick = L => L[floor(random() * L.length)], cem = v => round(v / 50) * 50, num = (x, a, b, d) => (Number.isFinite(x) ? clamp(x, a, b) : d);
// Horas de sol que os pedreiros levam em cada fase; o que custa mandar vir o material; a comida da malta; o respeito que é preciso para ela aparecer
const HORAS = 5, SOL = [7, 18], ENTREGA = 800, COMIDA = 1200, MALTA = 40, FALTA = 800, PRIMO = 2500, VEM = 135, VAI = 155;
const TINTA = [5, 2, 1, 3, 4, 0]; // a cor de fora escolhe a de dentro (js/casas/plantas.js)
const ROLA = ['Passa a régua, que está torto!', 'Mais massa, menos conversa.', 'Olha o almoço a chegar…', 'Esta parede tem mais juízo que eu.', 'Malembe-malembe, mas sobe.'];

// Os terrenos ficam sem capim, sem árvores e sem bancas por cima
export function constroi(c) { for (const L of Object.values(LOTES)) { (c.rapado ||= []).push([L.x, L.z, 108]); const C = cos(L.yaw), S = sin(L.yaw); for (const x of [-5.4, -1.8, 1.8, 5.4]) for (const z of [-6, -2, 2, 6]) c.livre.push([L.x + C * x + S * z, L.z - S * x + C * z, 3]); } }

export default class Lote {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.T = {}; this.S = null; this.V = {}; this.tr = {}; this.eq = null; this.t = 0; const eu = this; for (const id in LOTES) this.T[id] = new Terreno(g, id);
    for (const id in LOTES) { const a = this.T[id].em(0, 8.3); n.marca('lote:' + id, { x: a.x, z: a.z, get longe() { return eu.S ? undefined : 260; }, get letra() { return eu.S ? 'O' : 'T'; }, get cor() { return eu.S ? '#d98a2a' : '#8a6a3f'; }, get nome() { return eu.S ? 'A tua obra · ' + LOTES[id].nome : 'Terreno à venda · ' + LOTES[id].nome; }, quando: () => (eu.S ? eu.S.id === id && !eu.pronta : !eu.pronta) }); }
    this.L = n.lugar({ id: 'lote:obra', x: 0, z: 0, r: 2.5, semPolicia: true, texto: () => (this.S.f >= 5 ? 'Receber a chave da casa' : `A tua obra · ${FASES[this.S.f].nome}`), quando: () => !!this.S && !this.pronta && !g.missions.run, faz: () => (this.S.f >= 5 ? this.recebeChave() : this.menu()) });
    n.ouve('horas', h => this.horas(h)); n.ouve('semCasa', id => { if (id === 'propria') this.larga(); });
    n.dica({ id: 'lote:terreno', grupo: 'Casas', titulo: 'Terreno à venda', txt: 'Compra o chão e faz a tua casa em cinco fases. Pede os papéis antes de pagar.', quando: () => this.ao && !this.S }); n.dica({ id: 'lote:obra', grupo: 'Casas', titulo: 'A tua obra', txt: 'Fala com a placa da obra: compra o material e escolhe quem faz o trabalho.', quando: () => !!this.S && this.ao === this.S.id && !this.pronta });
  }
  // A casa está feita e a chave entregue
  get pronta() { return !!this.S && this.S.f >= 5 && !!this.n.m.casas?.tem('propria'); }
  get sitio() { if (!this.S) return null; const a = this.T[this.S.id].em(-5.65, 7.9); return { x: a.x, z: a.z }; }
  // O terreno por vender mais perto, ou o mais barato que se pode pagar
  livre1() { const kz = this.g.player.money, L = Object.keys(LOTES).sort((a, b) => LOTES[a].preco - LOTES[b].preco), id = L.filter(i => LOTES[i].preco <= kz).pop() || L[0], a = this.T[id].em(0, 8.3); return { id, x: a.x, z: a.z }; }
  get respeito() { return this.n.m.fama?.respeito ?? 0; }

  // ---------- O que se vê ----------
  sujo() { const S = this.S; if (S) { const T = this.T[S.id]; if (T.M) T.mostra(this.cara(S.id)); } }
  cara(id) { const S = this.S; return S?.id === id ? { f: S.f, p: S.p, tel: S.tel, cor: S.cor, luz: S.luz || 'contrato', mat: S.mat, meu: 1 } : { f: 0, p: 0 }; }
  poeL() { const S = this.S; if (!S) return; const t = this.T[S.id], a = S.f >= 5 ? t.em(-2.4, 8) : t.em(-5.65, 7.7); Object.assign(this.L, { x: a.x, z: a.z, y: a.y }); this.n.t = 0; }
  update(dt) {
    if (this.mudo || (this.t -= dt) > 0) return; this.t = 0.5; const g = this.g, n = this.n, F = g.focus; this.ao = null; for (const id in this.T) { const t = this.T[id], d = hypot(t.x - F.x, t.z - F.z); if (d < 22) this.ao = id; if (d < VEM || t.M && d < VAI) t.mostra(this.cara(id)); else if (t.M) t.mostra(null); this.vendedor(id, d); }
    this.pedreiros(); this.primo();
  }

  // ---------- Quem vende ----------
  vendedor(id, d) {
    const g = this.g, n = this.n, v = this.V[id]; if (v?.e.gone) { n.tira('lote:v:' + id); delete this.V[id]; return; } const quer = !this.S && d < 70 && !n.dentro && g.sky.hour > 6.5 && g.sky.hour < 20;
    if (quer && !v) { const t = this.T[id], a = t.em(1.7, 7.9), [nome, look] = LOTES[id].quem, e = g.peds.spawn({ pos: g.player.pos.clone().set(a.x, a.y, a.z), look, set: { keep: true, friend: true, st: 'idle', yaw: t.yaw, wt: 1e9, variante: 0, escala: 1 } }); if (!e) return; e.yaw = t.yaw; e.nomeM = nome; this.V[id] = { e, pt: g.time + 4 }; n.lugar({ id: 'lote:v:' + id, pos: e.pos, x: a.x, z: a.z, r: 2.7, semPolicia: true, texto: `Falar com ${nome} · terreno`, quando: () => !e.gone && e.st !== 'rag' && !this.S && !g.missions.run, faz: () => this.vende(id, e) }); }
    else if (v && (!quer && d > 90 || this.S)) this.tiraVendedor(id, d < 90); else if (v && g.time > v.pt && !n.falando) { v.pt = g.time + 9 + random() * 9; v.e.gesto?.(pick([POSE.conversa, POSE.aponta, POSE.telefona]), 4); }
  }
  tiraVendedor(id, anda) { const v = this.V[id]; if (!v) return; delete this.V[id]; this.n.tira('lote:v:' + id); if (anda && !v.e.gone) { v.e.keep = v.e.friend = false; v.e.larga?.(); v.e.st = 'walk'; v.e.wt = 0; } else this.g.peds.remove(v.e); }
  preco(id) { return cem(LOTES[id].preco * (this.tr[id]?.menos ? 0.92 : 1)); }
  async vende(id, e) {
    const g = this.g, n = this.n, L = LOTES[id], q = L.quem[0], K = this.tr[id] ||= {}; if (this.pronta || n.m.casas?.tem('propria')) return n.conversa(q, 'Já tens casa feita com as tuas mãos. Deixa chão para os outros!', null, { corpo: e }); let t = K.ja ? 'Voltaste! O terreno ainda cá está à tua espera.' : [`${n.m.casas?.ola() || 'Boas.'} Procuras chão para fazer casa?`, `Catorze por quinze metros. ${L.txt}`]; K.ja = 1;
    for (;;) {
      const kz = this.preco(id), r = await n.conversa(q, t, [{ t: `Fico com ele: ${fmtKz(kz)}`, v: 'sim', ok: n.tem(kz) }, ...(K.papel ? [] : [{ t: 'Posso ver os papéis?', v: 'papel' }]), ...(K.menos ? [] : [{ t: 'Faz lá um jeito no preço', v: 'menos' }]), { t: 'Quanto custa fazer a casa?', v: 'conta' }, { t: 'Vou pensar', v: 'nada' }], { corpo: e });
      if (r === 'papel') { K.papel = 1; e.gesto?.(POSE.le, 3); t = ['Papel da administração, com carimbo e tudo. Lê à vontade.', 'Quem pede papéis dorme descansado.']; continue; }
      if (r === 'menos') { K.menos = 1; e.gesto?.(POSE.conversa, 2); t = `Está bem, está bem. Fica por ${fmtKz(this.preco(id))}, e não se fala mais.`; continue; }
      if (r === 'conta') { t = [`Material para as cinco fases: uns ${fmtKz(FASES.reduce((s, f) => s + f.kz, 0))}.`, 'Se trabalhares tu, poupas os pedreiros. Vai-se fazendo, malembe-malembe.']; continue; }
      if (r !== 'sim') { if (r === 'nada') await n.conversa(q, 'O chão não foge. Mas os compradores também não dormem.', null, { corpo: e }); return; }
      if (!n.paga(kz, 'Terreno · ' + L.nome)) return; e.gesto?.(POSE.mostra, 2); await n.conversa(q, K.papel ? 'Aqui tens o papel, em teu nome. Boa obra!' : 'É teu! Papéis? Ah… depois a gente trata disso.', null, { corpo: e }); this.compra(id, kz, K.papel); return;
    }
  }
  compra(id, kz, papel) { const g = this.g; if (this.S) return false; this.S = { id, f: 0, p: 0, mat: 0, modo: null, tel: 'zinco', cor: 0, luz: '', papel: papel ? 1 : 0, outro: 0, pede: 0, pediu: 0, fez: '', gasto: kz }; for (const k in LOTES) this.tiraVendedor(k, true); this.poeL(); this.t = 0; g.audio.success(); g.hud.banner('O terreno é teu', `${LOTES[id].nome}. Fala com a placa para começares a obra`, 'bom'); this.n.m.fama?.muda({ r: 1 }); this.n.avisa('terreno', id); g.save(); return true; }

  // ---------- A placa da obra ----------
  maoDeObra() { const S = this.S, F = FASES[S.f]; return cem(F.mao * (1 - S.p)) + (S.f === 3 && !S.luz ? LUZ.contrato : 0); }
  estado() {
    const S = this.S, F = FASES[S.f]; if (S.outro === 1) return 'Há alguém a dizer que o terreno é dele. Resolve isso primeiro'; if (S.pede) return 'Os pedreiros estão parados: acabou o cimento'; if (S.modo === 'pedreiros') { const h = max(1, Math.ceil((1 - S.p) * HORAS)); return `Os pedreiros vão a ${floor(S.p * 100)} %. Faltam ${h} ${h === 1 ? 'hora' : 'horas'} de sol`; } return S.mat ? (S.p > 0.01 ? `Fase a ${floor(S.p * 100)} %. O material está no terreno` : `${F.txt}. O material já cá está`) : `${F.txt}. Falta o material`;
  }
  menu() {
    const g = this.g, n = this.n, S = this.S, F = FASES[S.f]; if (S.p >= 1) { this.fecha(S.modo || 'maos'); return; } const depois = f => () => { n.daqui(0.15, f); }, O = [];
    const manda = (tel, nome, desc) => ({ nome, desc, preco: kzFase(S.f, tel) + ENTREGA, faz: () => { S.tel = tel; S.gasto += kzFase(S.f, tel) + ENTREGA; n.daqui(0.15, () => this.chega()); } });
    if (S.outro === 1) O.push({ nome: 'Falar com quem reclama o terreno', desc: 'Está à espera ao pé do portão', ok: false });
    else if (S.pede) O.push({ nome: 'Mandar vir o cimento que falta', desc: 'Os pedreiros recomeçam logo', preco: S.pede, faz: () => { S.gasto += S.pede; S.pede = 0; g.hud.toast('Os pedreiros voltaram ao trabalho', 'bom'); g.save(); } });
    else if (!S.mat) { O.push({ titulo: 'Material' }); if (S.f === 2) O.push(manda('zinco', 'Cobrir de zinco', 'Barrotes e chapas. Barato e rápido'), manda('laje', 'Bater uma laje', 'Ferro e betão. Mais cara, e fica-se com terraço')); else O.push(manda(S.tel, 'Mandar vir o material', `${F.mat}. Trazem-no de camião`)); O.push({ nome: 'Comprar na ferragem', desc: `Quem lá vai não paga os ${fmtKz(ENTREGA)} da entrega`, valor: 'Ir lá', faz: () => this.paraFerragem() }); }
    else if (S.modo !== 'pedreiros') { const r = this.respeito, m = this.maoDeObra(); O.push({ titulo: 'Quem faz o trabalho?' }, { nome: 'Com as minhas mãos', desc: 'Uns 2 minutos. Não custa nada e ganhas respeito', valor: 'Grátis', faz: depois(() => this.trabalha('maos')) }, { nome: 'Chamar a malta', desc: r >= MALTA ? 'Metade do trabalho para ti. Pagas a comida' : `Só aparece quem te respeita: tens ${r}, precisas de ${MALTA}`, preco: COMIDA, ok: r >= MALTA && n.tem(COMIDA), faz: () => { S.gasto += COMIDA; n.daqui(0.15, () => this.trabalha('malta')); } }, { nome: 'Pagar aos pedreiros', desc: S.f === 3 ? 'Fazem tudo num dia, com contrato da luz' : 'Fazem tudo num dia de sol. Podem pedir mais cimento', preco: m, faz: () => { S.gasto += m; n.daqui(0.15, () => this.contrata()); } }); }
    O.push({ titulo: 'Terreno' }, { nome: 'Vender como está', desc: 'Recebes 60 % do que já gastaste', valor: '+' + fmtKz(this.valeAgora()), faz: depois(() => this.vendeTudo()) }); n.menu({ titulo: `Obra · ${F.nome}`, sub: () => this.estado(), itens: O });
  }
  valeAgora() { return cem(this.S.gasto * 0.6); }
  async vendeTudo() { const g = this.g, n = this.n, v = this.valeAgora(); if (await n.escolhe([{ t: `Vender já por ${fmtKz(v)}`, v: 0 }, { t: 'Não. Esta casa é para acabar', v: 1 }]) !== 0 || !this.S) return; this.larga(); n.recebe(v, 'Terreno vendido'); g.hud.banner('Terreno vendido', 'Outro sonho virá', undefined); g.save(); }
  larga() { this.mandaEmbora(); this.S = null; this.t = 0; this.tr = {}; this.tiraPrimo(); }
  // O camião descarrega: um instante às escuras, e está tudo ao pé da betoneira
  async chega() {
    const g = this.g, n = this.n, S = this.S, A = g.audio; if (!S) return; if (g.cut) { this.poeMaterial(); return; } g.cut = true; g.fade(1); await n.espera(0.5); A.burst?.(1.6, 160, 90, 0.16, 'lowpass', 0.7); A.tone?.(330, 330, 0.3, 0.06, 'sawtooth', 0.3); A.burst?.(0.7, 900, 240, 0.16, 'lowpass', 0.7, 1.3); await n.espera(1.7); this.poeMaterial(); g.cut = false; g.fade(0); n.daqui(0.7, () => this.S === S && this.menu());
  }
  poeMaterial() { const S = this.S; if (!S) return; S.mat = 1; this.sujo(); this.g.hud.toast(`Material na obra: ${(S.f === 2 && S.tel === 'laje' ? FASES[2].matLaje : FASES[S.f].mat).toLowerCase()}`, 'bom'); this.g.save(); }
  ferragem() { const F = this.g.focus, L = (this.n.m.portas?.L || []).filter(l => l.t === 'ferragem'); let b = null, m = 1e9; for (const l of L) { const d = hypot(l.x - F.x, l.z - F.z); if (d < m) { m = d; b = l; } } return b; }
  paraFerragem() { const l = this.ferragem(), g = this.g; if (!l) return; g.userGoal(l.x, l.z); g.hud.toast(`Caminho marcado: ${l.nome}`); }
  // Ao balcão da ferragem (js/portas/servicos.js)
  loja(quem, e) {
    const n = this.n, S = this.S, diz = t => n.conversa(quem, t, null, { corpo: e }); if (!S || this.pronta || S.f >= 5) return diz(this.pronta ? 'Então, essa casa? Já sei que ficou bonita!' : 'Material só faz sentido com terreno. Compra o chão primeiro.'); if (S.mat) return diz(`O material para ${FASES[S.f].nome.toLowerCase()} já lá está. Agora é suar.`);
    const v = (tel, nome, desc) => ({ nome, desc, preco: kzFase(S.f, tel), faz: () => { S.tel = tel; S.gasto += kzFase(S.f, tel); this.poeMaterial(); } }), F = FASES[S.f]; n.menu({ titulo: `Material · ${F.nome}`, sub: 'O moço leva tudo ao teu terreno, sem taxa de entrega', itens: S.f === 2 ? [v('zinco', 'Barrotes e chapas de zinco', 'Barato e rápido de pôr'), v('laje', 'Ferro e betão para a laje', 'Mais cara, e fica-se com terraço')] : [v(S.tel, F.mat, F.txt)] });
  }
  escolheCor() { const n = this.n, S = this.S; return n.menu({ titulo: 'A cor da casa', sub: 'É a que se vê da rua', voltar: `Fica ${CORES_CASA[S.cor].nome.toLowerCase()}`, itens: CORES_CASA.map((c, i) => ({ nome: c.nome, cor: c.c, faz: () => { S.cor = i; } })) }).espera; }

  // ---------- Trabalhar ----------
  async trabalha(como) { const S = this.S; if (!S || !S.mat || S.modo === 'pedreiros') return; S.modo = como; const [L, q] = missaoDaFase(this, como); await this.n.m.missoes.corre(L, q); }
  recebeChave() { const [L, q] = missaoDaChave(this); return this.n.m.missoes.corre(L, q); }
  // Uma fase chegou ao fim. como: 'maos', 'malta' ou 'pedreiros'
  fecha(como) {
    const S = this.S, g = this.g; if (!S || S.f >= 5) return; const F = FASES[S.f]; if (S.f === 3 && !S.luz) S.luz = 'contrato'; S.fez = como; if (S.f === 4) { this.acabada(); this.poeL(); g.hud.toast('A tua casa está pronta! Passa por lá para receberes a chave', 'bom'); } else { S.f++; S.p = 0; S.mat = 0; } S.modo = null; S.pede = 0; this.mandaEmbora(); this.n.m.fama?.muda({ r: como === 'pedreiros' ? 1 : 3 }); g.stats.fases = (g.stats.fases || 0) + 1; this.sujo(); this.t = 0;
    if (S.f < 5) this.n.daqui(como === 'pedreiros' ? 0 : 4, () => g.hud.toast(como === 'pedreiros' ? `Obra: ${F.nome.toLowerCase()} já está. Falta ${FASES[S.f].nome.toLowerCase()}` : `A seguir: ${FASES[S.f].nome.toLowerCase()}`, 'bom')); g.save();
  }
  acabada() { const S = this.S; S.f = 5; S.p = 0; S.mat = 0; this.sujo(); this.poeL(); }
  // As chaves na mão: a casa passa a ser como as outras (js/mod/casas.js)
  entrega() {
    const S = this.S, C = this.n.m.casas, g = this.g; if (!S || !C) return; if (S.f < 5) { this.fecha('maos'); } S.modo = null; const valor = cem(S.gasto * 1.1); if (!C.poePropria(S.id)) return; C.assina('propria', 'compra', cem(valor * 0.046), true); const c = C.c.propria; Object.assign(c, { l: S.id, valor, puxada: S.luz === 'puxada' ? 1 : 0, tinta: TINTA[S.cor] ?? 4 }); g.stats.obras = (g.stats.obras || 0) + 1; this.n.m.fama?.muda({ r: 5 }); this.n.m.missoes?.publica?.('Mais uma casa nasceu do capim', `${this.n.nome()} levantou casa no bairro ${LOTES[S.id].nome}, fase a fase.`); this.n.daqui(5, () => g.hud.toast('Falta mobilar: entra e vê «Móveis, pintura e contas»')); g.save();
  }

  // ---------- Os pedreiros ----------
  contrata() { const S = this.S, g = this.g, faz = () => { S.modo = 'pedreiros'; this.t = 0; g.hud.banner('Obra a andar', `${MESTRE} trabalha das 7h às 18h`, 'bom'); this.n.m.fama?.muda({ r: 0.5 }, true); g.save(); }; if (S.f === 4) this.escolheCor().then(() => this.S === S && faz()); else faz(); }
  // h: horas de jogo que passaram (a dormir também conta). Só se trabalha com sol
  horas(h) {
    const S = this.S; if (!S || S.modo !== 'pedreiros' || S.pede || S.outro === 1 || !(h > 0)) return; const b = this.g.sky.hour, a = b - min(h, 48); let s = 0; for (let d = floor(a / 24) - 1; d <= floor(b / 24); d++) s += max(0, min(b, d * 24 + SOL[1]) - max(a, d * 24 + SOL[0])); if (!s) return; const p = S.p; S.p = min(1, p + s / HORAS);
    if (!S.pediu && (S.f === 1 || S.f === 2) && p < 0.5 && S.p >= 0.5 && random() < 0.6) { S.pediu = 1; S.p = 0.5; S.pede = FALTA; this.g.hud.toast(`${MESTRE}: «Acabou o cimento. Passa pela obra!»`, 'alerta'); this.mandaEmbora(); }
    this.sujo(); if (S.p >= 1) this.fecha('pedreiros');
  }
  pedreiros() {
    const g = this.g, n = this.n, S = this.S, t = S && this.T[S.id], h = g.sky.hour, perto = t && hypot(t.x - g.focus.x, t.z - g.focus.z) < (this.eq ? 85 : 62), quer = perto && S.modo === 'pedreiros' && S.f < 5 && !S.pede && S.outro !== 1 && h > SOL[0] && h < SOL[1] && !n.dentro; if (!quer) { this.mandaEmbora(); return; }
    const k = `${S.f}${S.f === 1 && S.p > 0.47 ? 'b' : ''}${S.f === 4 && S.p >= 0.5 ? 'c' : ''}${S.tel}`; if (this.eq && this.eq.k !== k) this.mandaEmbora(); if (this.eq) { const E = this.eq; if (E.L.some(q => q.e.gone)) { this.mandaEmbora(); return; } if (g.time > E.fala && !n.falando && this.ao) { E.fala = g.time + 14 + random() * 12; g.vida?.fala?.diz(pick(E.L).e, pick(ROLA), 2.6); } return; }
    const Q = postos(S.f, S.p, S.tel), E = this.eq = { k, L: [], fala: g.time + 5 }, poe = (look, x, z, y, yaw) => { const a = t.em(x, z), e = g.peds.spawn({ pos: g.player.pos.clone().set(a.x, y, a.z), look, set: { keep: true, friend: true, st: 'idle', yaw, wt: 1e9, chao: y, variante: 0, escala: 1 } }); if (e) e.yaw = yaw; return e; };
    [['obra2', 0], ['estiv1', 1]].forEach(([look, i]) => { const q = Q[i], e = poe(look, q.x, q.z, t.y + q.h, t.yaw + q.yaw); if (e) E.L.push({ e, tira: noPosto(g, t, e, q) }); }); const m = poe('obra1', -4.3, 5.3, t.y, t.yaw + 0.4); if (m) { m.nomeM = MESTRE; E.L.push({ e: m }); n.lugar({ id: 'lote:mestre', pos: m.pos, x: m.pos.x, z: m.pos.z, r: 2.4, texto: 'Falar com o ' + MESTRE, quando: () => !m.gone && m.st !== 'rag' && !g.missions.run, faz: () => this.fala(m) }); }
  }
  async fala(e) { const S = this.S; const r = await this.n.conversa(MESTRE, S.p < 0.4 ? 'Ainda agora começámos. Mas já se vê alguma coisa, não vês?' : S.p < 0.8 ? 'Vai a mais de meio. Hoje ninguém pára para o futebol.' : 'Está quase. Traz a gasosa fresca, que a gente merece.', ['Ver as contas da obra', 'Força aí, mestre!'], { corpo: e }); if (r === 0) this.menu(); else if (r === 1) e.gesto?.(POSE.acena, 2); }
  mandaEmbora() { const E = this.eq; if (!E) return; this.eq = null; this.n.tira('lote:mestre'); for (const { e, tira } of E.L) { tira?.(); if (!e.gone) this.g.peds.remove(e); } }

  // ---------- Quem não pediu os papéis ----------
  primo() {
    const g = this.g, n = this.n, S = this.S; if (this.pr) { const e = this.pr; if (e.gone || S?.outro !== 1) this.tiraPrimo(true); else if (hypot(e.pos.x - g.focus.x, e.pos.z - g.focus.z) > 110) this.tiraPrimo(); return; }
    if (!S || S.papel || S.outro === 2 || S.f < 1 || S.f > 4 || this.ao !== S.id || g.missions.run || !n.livre() || g.sky.hour < 7 || g.sky.hour > 19) return; const t = this.T[S.id], a = t.em(-1.2, 8.4), e = g.peds.spawn({ pos: g.player.pos.clone().set(a.x, a.y, a.z), look: 'kotaj', set: { keep: true, friend: true, st: 'idle', yaw: t.yaw, face: true, wt: 1e9, variante: 1, escala: 1 } }); if (!e) return; S.outro = 1; this.pr = e; e.yaw = t.yaw; e.nomeM = 'Kota Sabalo'; this.mandaEmbora(); g.vida?.fala?.diz(e, 'Xé! Quem te deixou fazer obra aqui?', 3.4); g.hud.toast('Alguém reclama o teu terreno', 'alerta'); n.lugar({ id: 'lote:primo', pos: e.pos, x: a.x, z: a.z, r: 2.7, texto: 'Falar com o Kota Sabalo', quando: () => !e.gone && e.st !== 'rag' && !g.missions.run, faz: () => this.primoFala(e) });
  }
  async primoFala(e) {
    const g = this.g, n = this.n, S = this.S, q = 'Kota Sabalo', r = await n.conversa(q, ['Este chão era da minha avó. O meu primo vendeu-to sem me dizer.', 'Papel, tens? Eu também não. Então conversamos.'], [{ t: `Dar-lhe ${fmtKz(PRIMO)} e ficar em paz`, v: 'kz', ok: n.tem(PRIMO) }, { t: 'A rua toda sabe que o comprei', v: 'rua' }, { t: 'Volto já com quem mo vendeu', v: '' }], { corpo: e }); if (!r || !this.S) return;
    if (r === 'rua' && this.respeito < 35) { e.gesto?.(POSE.discute, 2); await n.conversa(q, 'Que rua? Ainda ninguém aqui te conhece. (Precisas de 35 de respeito.)', null, { corpo: e }); return; } if (r === 'kz' && !n.paga(PRIMO, 'Acordo do terreno')) return; if (r === 'kz') S.gasto += PRIMO; await n.conversa(q, r === 'kz' ? 'Assim é que se fala. Vou à administração contigo, e fica em teu nome.' : 'Hum… A Dona da esquina também disse isso. Pronto, fica. Mas convida-me para a festa!', null, { corpo: e }); S.outro = 2; S.papel = 1; this.n.m.fama?.muda({ r: 1 }); g.hud.toast('O terreno já está em teu nome', 'bom'); this.tiraPrimo(true); g.save();
  }
  tiraPrimo(anda) { const e = this.pr; if (!e) return; this.pr = null; this.n.tira('lote:primo'); if (e.gone) return; if (anda) { e.keep = e.friend = false; e.larga?.(); e.st = 'walk'; e.wt = 0; } else this.g.peds.remove(e); if (this.S?.outro === 1) this.S.outro = 0; }

  // ---------- Telemóvel e gravação ----------
  linhas() { const g = this.g, S = this.S; if (this.pronta) return []; const p = S ? this.sitio : this.livre1(); return [{ nome: S ? `A tua obra · ${LOTES[S.id].nome}` : 'Construir a tua casa', desc: S ? (S.f >= 5 ? 'Está pronta. Falta receber a chave' : `Fase ${S.f + 1} de 5: ${FASES[S.f].nome.toLowerCase()}. ${this.estado()}.`) : `Terrenos no Zango, em Camama e em Benfica, desde ${fmtKz(LOTES.zango.preco)}. Cinco fases, ao teu ritmo.`, valor: 'Ir lá', faz: () => { g.setRoute?.(p.x, p.z); g.hud.toast('Caminho marcado'); } }]; }
  guarda() { const S = this.S; if (!S) return undefined; const o = { i: S.id, f: S.f, p: round(S.p * 100) / 100, g: S.gasto }; if (S.mat) o.m = 1; if (S.modo === 'pedreiros') o.o = 1; if (S.tel === 'laje') o.t = 1; if (S.cor) o.c = S.cor; if (S.luz) o.l = S.luz === 'puxada' ? 2 : 1; if (S.papel) o.a = 1; if (S.outro === 2) o.x = 1; if (S.pede) o.d = 1; if (S.pediu) o.e = 1; if (S.fez === 'pedreiros') o.z = 1; return o; }
  carrega(o) {
    this.mandaEmbora(); this.tiraPrimo(); this.S = null; this.tr = {}; this.t = 0; const C = this.n.m.casas, c = C?.tem('propria') ? C.c.propria : null;
    if (o && typeof o === 'object' && Object.hasOwn(LOTES, String(o.i))) { const f = floor(num(o.f, 0, 5, 0)); this.S = { id: o.i, f, p: f < 5 ? num(o.p, 0, 1, 0) : 0, mat: f < 5 && o.m ? 1 : 0, modo: f < 5 && o.m && o.o ? 'pedreiros' : null, tel: o.t ? 'laje' : 'zinco', cor: floor(num(o.c, 0, CORES_CASA.length - 1, 0)), luz: o.l === 2 ? 'puxada' : o.l || f > 3 ? 'contrato' : '', papel: o.a ? 1 : 0, outro: o.x ? 2 : 0, pede: o.d ? FALTA : 0, pediu: o.e ? 1 : 0, fez: o.z ? 'pedreiros' : 'maos', gasto: round(num(o.g, 0, 1e6, LOTES[o.i].preco)) }; }
    if (c && (this.S?.id !== c.l || this.S.f < 5)) this.S = { id: c.l, f: 5, p: 0, mat: 0, modo: null, tel: 'zinco', cor: 0, luz: c.puxada ? 'puxada' : 'contrato', papel: 1, outro: 2, pede: 0, pediu: 1, fez: 'maos', gasto: round((c.valor || 40000) / 1.1) }; this.poeL(); for (const id in this.T) if (this.T[id].M) this.T[id].mostra(this.cara(id));
  }
}
