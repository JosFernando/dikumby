// O que se faz nas lojas da rua (as salas estão em salas.js): comer à mesa, tratar feridas, cortar o cabelo, provar e comprar roupa, arranjar o carro,
// dormir no hotel, capas e toques, ler, guardar o kumbu, treinar, ver uma fita, escolher o disco, tirar retratos.
// Fica guardado: a conta no banco, a forma física, os livros lidos, a capa e o toque do telemóvel.
import * as THREE from 'three';
import { ALTO } from '../interior.js';
import { el } from '../nucleo.js';
import { PRATOS } from '../noite/pratos.js';
import { Guia, Ritmo } from '../gente/guia.js';
import { POSE } from '../gente/poses.js';
import { mao } from '../gente/maos.js';
import { gesto } from '../gente/gestos.js';
import { GENEROS } from '../musica/faixas.js';
import { CENARIOS } from './salas.js';
import { LIVROS } from './livros.js';
import { encomendas } from '../casas/encomendas.js';
import { FILMES, fita, brilho } from './filmes.js';
import { trato } from './gente.js';
import { atende } from '../bancos/balcao.js';
import { leve } from '../ficheiros.js';
import { clamp, damp, fmtKz } from '../util.js';
const { sin, cos, abs, min, max, floor, round, ceil, random, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[floor(random() * a.length)], pausa = ms => new Promise(r => setTimeout(r, ms)), k50 = v => ceil(v / 50) * 50;
const TECTO = 2e6, JURO = 0.004, JURO_MAX = 400, FORMA = 10, CEDO = 'Volta amanhã. O corpo também descansa.';

// ---------- O que se ouve ao entrar e ao sair ----------
const OLA = {
  comida: ['Entra! Cheira bem, não cheira?', 'Há mesa livre. Senta à vontade.', 'Chegaste mesmo na hora.'], bar: ['Boas! O que vai ser?', 'Entra, que está tudo fresquinho.', 'Balcão ou mesa?'], farmacia: ['Então, o que é que te dói?', 'Fala, que estou a ouvir.', 'Vieste {sozinha|sozinho}? Senta um bocado.'],
  salao: ['A cadeira do meio está livre!', 'Esse cabelo pede carinho.', 'Hoje sais daqui {outra|outro}.'], homem: ['Cadeira livre! Corte ou conversa?', 'Esse risco está a pedir lâmina.', 'Senta. É rápido e não dói.'], roupa: ['Vê à vontade. Provar não se paga.', 'Chegou pano novo hoje!', 'Essa cor ficava-te bem.'], alfaiate: ['Fato à medida? Abre os braços.', 'A minha fita não mente.', 'Bainha faz-se na hora.'],
  oficina: ['Qual é a maka do carro?', 'Barulho de quê? Faz lá com a boca.', 'Encosta à porta, que a gente vê.'], lava: ['Pó de Luanda? Tratamos disso.', 'Traz o carro. Sai a brilhar.'], hotel: ['Bem-{vinda|vindo}. É para descansar?', 'Temos quarto sossegado nas traseiras.', 'O elevador hoje até anda.'], telefones: ['Ecrã partido? Acontece a todos.', 'Capa nova, telefone novo.', 'Queres um toque que ninguém tem?'],
  ferragem: ['Cimento, zinco ou só um prego?', 'Quem constrói sozinho merece desconto. Quase.', 'Leva luvas, que a mão agradece.'], moveis: ['Senta-te no sofá. Vais querer levar.', 'Uma casa sem cama é um armazém!', 'Entregamos e montamos no mesmo dia.'], livros: ['Baixinho, que há gente a ler.', 'Os livros de Angola estão deste lado.', 'Procuras história ou conversa?'], banco: ['Guardar ou levantar?', 'Aqui o kumbu dorme descansado.', 'Próximo, se faz favor!'], ginasio: ['Bora! Aquece primeiro.', 'Hoje é treino ou é desculpa?', 'Trouxeste água?'], cinema: ['A fita está quase a começar.', 'Telemóvel no silêncio, sim?', 'Pipoca doce ou salgada?'],
  discos: ['Ouve só este baixo!', 'Semba antigo ou coisa nova?', 'Aqui dança-se entre as caixas.'], fotos: ['Sorriso pronto?', 'Tipo passe ou para emoldurar?', 'O pôr do sol é o fundo mais pedido.'],
};
const TCHAU = ['[Obrigada|Obrigado]! Volta sempre.', 'Leva saúde!', 'Já sabes a casa. Volta.', 'Cuida-te lá fora.'];
export const CAPAS = [['Preta', '#0c1115'], ['Laranja sol', '#d9531e'], ['Azul baía', '#1f5f9f'], ['Verde-mar', '#0e7f74'], ['Amarelo táxi', '#e0b52a'], ['Rosa choque', '#c9527f'], ['Vermelha', '#b3261a'], ['Branca', '#e9e6dc']];
// Um toque: [nota, quando, duração, onda]
export const TOQUES = [['De origem', null], ['Semba de bolso', [[392, 0, 0.11], [523, 0.15, 0.11], [659, 0.3, 0.16], [587, 0.52, 0.11], [523, 0.67, 0.11], [440, 0.82, 0.22]]], ['Kuduro', [[196, 0, 0.07, 'square'], [196, 0.12, 0.07, 'square'], [294, 0.24, 0.07, 'square'], [196, 0.42, 0.07, 'square'], [349, 0.54, 0.07, 'square'], [294, 0.66, 0.12, 'square']]], ['Buzina de táxi', [[440, 0, 0.12, 'sawtooth'], [554, 0, 0.12, 'sawtooth'], [440, 0.2, 0.12, 'sawtooth'], [554, 0.2, 0.12, 'sawtooth'], [440, 0.4, 0.4, 'sawtooth'], [554, 0.4, 0.4, 'sawtooth']]], ['Grilo do quintal', [[2300, 0, 0.05], [2300, 0.09, 0.05], [2300, 0.18, 0.05], [2300, 0.6, 0.05], [2300, 0.69, 0.05], [2300, 0.78, 0.05]]]];
const CORES_CARRO = [['Telha', '#d9531e'], ['Mostarda', '#e0a530'], ['Vinho', '#8c1d18'], ['Verde-garrafa', '#24523f'], ['Azul baía', '#0b6f86'], ['Azul-escuro', '#1f3f66'], ['Café', '#5b3a2a'], ['Branco', '#e6e2d8'], ['Cinza', '#7d8287'], ['Preto', '#16181b'], ['Areia', '#c98f63'], ['Ameixa', '#6a2f4a']];

export class Servicos {
  constructor(M) {
    this.M = M; this.g = M.g; const n = this.n = M.n; this.zera(); n.estilo('servicos', CSS); n.dica({ id: 'lojas-rua', grupo: 'Lojas', titulo: 'Lojas de porta aberta', txt: 'Entra a andar em qualquer loja aberta: come à mesa, corta o cabelo, prova roupa, arranja o carro, treina ou vê uma fita.' });
  }
  // Depois de um assalto, a sede do Banco da Baía só reabre no dia seguinte
  get fechado() { return this.dia < this.reabre && this.reabre <= this.dia + 1; }
  assaltaram() { this.reabre = this.dia + 1; }
  zera() { this.reabre = 0; this.kz = 0; this.kd = 0; this.forma = 0; this.fd = -99; this.passe = -99; this.tr = {}; this.meus = new Set(); this.lidos = new Set(); this.premio = 0; this.capa = 0; this.capas = new Set([0]); this.toque = 0; this.toques = new Set([0]); }
  get dia() { return this.n.m.perfil?.dia ?? 0; }
  guarda() { const o = {}; if (this.fechado) o.x = this.reabre; if (this.kz) o.b = [this.kz, this.kd]; if (this.forma > 0) o.g = [+this.forma.toFixed(1), this.fd]; if (this.meus.size) { o.l = [...this.meus]; o.r = [...this.lidos]; if (this.premio) o.p = 1; } if (this.capas.size > 1) o.c = [this.capa, ...this.capas]; if (this.toques.size > 1) o.t = [this.toque, ...this.toques]; return Object.keys(o).length ? o : undefined; }
  carrega(o) {
    this.zera(); const I = (L, N) => (Array.isArray(L) ? L.filter(i => Number.isInteger(i) && i >= 0 && i < N) : []), num = (v, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : a); if (o?.x) this.reabre = num(o.x, 0, 1e6); if (Array.isArray(o?.b)) { this.kz = round(num(o.b[0], 0, TECTO)); this.kd = num(o.b[1], 0, 1e6); } if (Array.isArray(o?.g)) { this.forma = num(o.g[0], 0, FORMA); this.fd = num(o.g[1], 0, 1e6); }
    this.meus = new Set(I(o?.l, LIVROS.length)); this.lidos = new Set(I(o?.r, LIVROS.length)); this.premio = o?.p ? 1 : 0; const c = I(o?.c, CAPAS.length), t = I(o?.t, TOQUES.length); if (c.length) { this.capas = new Set([0, ...c]); this.capa = c[0]; } if (t.length) { this.toques = new Set([0, ...t]); this.toque = t[0]; } this.poeCapa();
  }
  poeCapa() { document.documentElement.style?.setProperty?.('--capa', CAPAS[this.capa][1]); }
  // Toca o telefone com o toque escolhido; falso se for o de origem (js/mod/telemovel.js)
  toca(i = this.toque) { const T = TOQUES[i]?.[1]; if (!T) return false; for (const [f, q, d, o] of T) this.g.audio.tone?.(f, f, d, o === 'square' || o === 'sawtooth' ? 0.06 : 0.12, o || 'triangle', q); return true; }
  // Quem treina corre mais tempo sem se cansar; sem treinar, a forma vai-se embora devagar
  get folego() { return this.forma > 0 ? max(0, this.forma - max(0, this.dia - this.fd - 2) * 0.5) : 0; }
  fala(s, L, seg = 2.6) { if (s.e && !s.e.gone) this.M.V.diz(s.e, L, s.p, seg); }

  // ---------- Pontos de cada sala ----------
  poe(k, s, l, p) {
    const nome = trato(p), g = this.g, n = this.n, [x, z] = s.ao, L = (id, x, z, r, texto, faz, quando = () => true) => k.lugar({ id: `${id}:${l.id}`, x, z, r, texto, faz, quando }), kz = (t, v) => fmtKz(n.preco(t, v)), B = (texto, faz) => L('balcao', x, z, 1.45, texto, faz);
    switch (l.t) {
      case 'comida': if (l.bar) B('Pedir ao balcão', () => n.m.noite?.copos.balcao({ titulo: l.nome, quem: nome, corpo: s.e, comida: () => this.petiscos(s, l) })); else B('Ver a ementa', () => this.ementa(s, l)); L('mesa', s.lug[0] - 0.95, s.lug[1] + 0.6, 1.05, 'Sentar à mesa', () => this.ementa(s, l)); break;
      case 'farmacia': B(`Falar com ${nome}`, () => this.farmacia(s, l)); L('balanca', ...s.balanca, 0.95, 'Pesar', () => this.pesa(s)); break;
      case 'salao': { const c = () => this.cabelo(s, l); L('cadeira', ...s.ao, 1.3, () => `Sentar na cadeira · ${kz('servico', this.precoCabelo(l))}`, c); break; }
      case 'roupa': B('Ver a roupa', () => this.roupa(s, l)); s.prova = [-2.7, -1.75]; L('prova', ...s.prova, 1.05, 'Provar ao espelho', () => this.prova(s)); break;
      case 'oficina': B(l.lava ? 'Lavar o carro' : 'Tratar do carro', () => this.carro(s, l)); break;
      case 'hotel': B('Pedir um quarto', () => this.quarto(s, l)); break;
      case 'telefones': B('Capas e toques', () => this.telefone(s, l)); break;
      case 'ferragem': B('Ver o material', () => this.ferragem(s, l, nome)); break;
      case 'moveis': B('Ver os móveis', () => encomendas(n, { quem: nome, e: s.e, salta: 3 })); break;
      case 'livros': B('Ver os livros', () => this.livros(s, l)); L('leitura', s.lug[0], s.lug[1] + 0.75, 1.0, 'Sentar a ler', () => this.senta_ler(s, l), () => this.meus.size > 0); break;
      case 'banco': B(`Falar com ${nome}`, () => this.banco(s, l)); L('atm', ...s.atm, 1.05, 'Caixa automática', () => this.banco(s, l, true)); break;
      case 'ginasio': B(`Falar com ${nome}`, () => this.ginasio(s, l)); { const t = q => () => (this.passe === this.dia ? q : `${q} · ${kz('servico', 300)}`); L('pesos', s.pesos[0], s.pesos[1] + 0.35, 1.15, t('Levantar pesos'), () => this.treina(s, 'pesos')); L('saco', s.bate[0], s.bate[1] + 0.25, 1.15, t('Bater no saco'), () => this.treina(s, 'saco')); } break;
      case 'cinema': B(`Comprar bilhete · ${kz('servico', 500)}`, () => this.bilhete(s, l)); break;
      case 'discos': B('Escolher a música', () => this.discos(s, l)); break;
      case 'fotos': B(`Tirar retratos · ${kz('servico', 500)}`, () => this.retrato(s, l)); break;
    } n.m.familia?.pedido.balcao(k, s, l); void g;
  }
  // Na ferragem há o material da obra e há ferramentas de mão
  ferragem(s, l, nome) {
    const n = this.n, R = n.m.roubos, obra = () => n.m.lote?.loja(nome, s.e); if (!R) return obra(); return n.menu({ titulo: l.nome, sub: `Ao balcão: ${nome}`, voltar: 'Só estou a ver', itens: [{ nome: 'Material para a obra', desc: 'Cimento, blocos, zinco e tintas para a tua casa', faz: () => n.daqui(0.05, obra) }, { nome: 'Ferramentas', desc: 'Pé-de-cabra e berbequim', faz: () => n.daqui(0.05, () => R.loja(['pe', 'berbequim'], 'Ferramentas', l.nome)) }] });
  }
  chegou(s, l) { if (s.vazia) return; s.ola = 0.9; this.n.ensina('lojas-rua'); void l; }
  saiu(s, l) { s.escuro = false; void l; }
  dentro(s, l, p, dt) { if (s.ola > 0 && (s.ola -= dt) <= 0) this.fala(s, OLA[l.bar ? 'bar' : l.homem ? 'homem' : l.lava ? 'lava' : l.placa === 16 ? 'alfaiate' : l.t] || OLA.comida); }

  // ---------- Quem joga entra em cena ----------
  // Senta-se (ou fica de pé, com baixa 0) em lug [x, z, volta], de câmara emprestada, enquanto corre() anda. Devolve se chegou ao fim
  async cena(s, { nome, lug: [x, z, yaw], baixa = 0.5, pose = POSE.senta, na, cam, olho, fov = 50, antes, corre, depois }) {
    const g = this.g, n = this.n, J = g.player, onde = J.pos.clone(); let fim = false, bem = false; if (g.cut || !n.comeca(nome, () => { fim = true; })) return false; const G = new Guia(g), S = { G, get vivo() { return !fim && n.dentro === s && !g.dying; }, espera: async seg => { const t = g.time + seg; while (S.vivo && g.time < t) await n.espera(0.03); return S.vivo; }, /* f(dt) em cada passo (é lá que se lêem as teclas) até devolver verdadeiro */ cada: f => n.m.gente.cada(dt => !S.vivo || !!f(dt)) };
    try {
      g.cut = true; g.fade(1); await pausa(400); J.pos.x = s.O.x + x; J.pos.z = s.O.z + z; J.yaw = yaw; G.liga(); G.fixo = ALTO; G.yaw = yaw; G.senta = baixa; G.pose = pose; if (na) G.segura(na); antes?.(S); const q = cam && n.m.casas.camara(s, ...cam); n.m.gente.olho.usa(olho || ((P, A) => { P.copy(q.P); P.x += sin(g.time * 0.16) * 0.09; A.copy(q.A); return fov; }), this, 0.05); await pausa(90); g.cut = false; g.fade(0); await corre(S); bem = S.vivo;
      if (bem) { g.cut = true; g.fade(1); await pausa(330); }
    } finally { depois?.(S); n.m.gente.olho.solta(this); G.apos = null; G.larga(); if (n.dentro === s) { const f = s.livreEm(onde.x - s.O.x, onde.z - s.O.z); J.place(s.O.x + f[0], ALTO + 0.04, s.O.z + f[1], J.yaw); J.cam.t = null; } if (g.cut && !g.dying) { g.cut = false; g.fade(0); } if (n.act?.nome === nome) n.acaba('fim'); }
    return bem;
  }
  // Um serviço que não se vê fazer: escurece, ouve-se trabalhar, e já está
  async trata(s, f, som, L) { const g = this.g; if (g.cut) { f(); return; } g.cut = true; g.fade(1); await pausa(380); for (let i = 0; i < 4; i++) { som?.(i); await pausa(250); } try { f(); g.save(); } finally { if (!g.dying) { g.cut = false; g.fade(0); } } if (L) this.fala(s, L); }

  // ---------- Comer ----------
  carta(l) { const N = this.n.m.noite.mesa; return PRATOS.filter(q => q.casas.includes(l.mesa)).sort((a, b) => N.ha(b) - N.ha(a)); }
  ementa(s, l) {
    const g = this.g, n = this.n, N = n.m.noite?.mesa; if (!N) return; n.painel({ titulo: l.nome, sub: 'Escolhe, que servem-te à mesa', classe: 'largo', constroi: (corpo, h) => { const G = el('div', 'sabores'); for (const q of this.carta(l)) { const v = n.preco('comida', q.preco), ha = N.ha(q), ok = ha && n.tem(v); G.append(N.cartao(q, [q.txt, ha ? `${fmtKz(v)}${N.prov[q.id] ? '' : ' · ainda não provaste'}` : N.quando(q)], () => { if (!ok) { g.audio.ui?.(0); g.hud.toast(ha ? 'Falta-te kumbu para este.' : N.quando(q), 'alerta'); return; } h.fecha(); if (n.paga(v, q.nome)) this.aMesa(s, q); }, !ok)); } corpo.append(G); } });
  }
  petiscos(s, l) { const n = this.n, N = n.m.noite.mesa; return this.carta(l).map(q => { const v = n.preco('comida', q.preco); return { nome: q.nome, desc: N.ha(q) ? q.txt : N.quando(q), valor: fmtKz(v), ok: N.ha(q) && n.tem(v), faz: () => { if (n.paga(v, q.nome)) this.aMesa(s, q); } }; }); }
  async aMesa(s, q) {
    const g = this.g, N = this.n.m.noite.mesa, [x, z] = s.lug; let prato = null, garfo = null; await this.cena(s, { nome: 'mesa', lug: s.lug, pose: POSE.mesa, cam: [x + 0.05, 0.98, z + 0.36, 0.8, 1.15, 1.8, 1.62], fov: 48, antes: () => { prato = N.prato(q); prato.visible = true; prato.position.set(s.O.x + x, ALTO + 0.747, s.O.z + z + 0.46); g.scene.add(prato); garfo = N.garfo(prato, { n: 5, ini: 1.1, cabeca: -0.22 }); },
      corre: async S => { this.fala(s, ['Bom apetite!', 'Cuidado, que está quente.', 'Se quiseres gindungo, é só pedir.'], 2.4); S.G.apos = (b, dt) => garfo.faz(b, dt); const t0 = g.time; while (S.vivo && !garfo.fim && g.time - t0 < garfo.dura + 3) await S.espera(0.05); }, depois: () => { garfo?.larga(); if (prato) { prato.removeFromParent(); N.larga_(prato); } } });
    if (this.n.dentro === s && !g.dying) N.efeito(q);
  }

  // ---------- Farmácia ----------
  farmacia(s, l) {
    const g = this.g, n = this.n, J = g.player, falta = max(0, 100 - J.health), v = n.preco('servico', k50(clamp(200 + falta * 14, 300, 1500))), Lj = n.m.lojas; void l;
    n.menu({ titulo: l.nome, sub: falta < 1 ? 'Estás de perfeita saúde' : falta < 40 ? 'Umas nódoas negras. Trata-se' : 'Isso está feio. Senta aí', itens: () => [{ nome: 'Tratar as feridas', desc: falta < 1 ? 'Não tens nada para tratar' : 'Desinfecta, cose e fica como nova', preco: falta < 1 ? 0 : v, valor: falta < 1 ? '—' : undefined, ok: falta >= 1, faz: () => this.trata(s, () => { J.health = 100; J.dmg = 0; g.audio.success?.(); }, i => g.audio.burst?.(0.22, 3200 - i * 300, 1400, 0.05, 'bandpass', 0.8), ['Pronto. E nada de confusões hoje.', 'Já está. Nem doeu, pois não?', 'Como {nova|novo}. Bebe água.']) }, { nome: 'Pensos para levar', desc: 'Vão na mochila, para quando fizerem falta', preco: n.preco('loja', 400), faz: () => { if (Lj) Lj.mochila.pensos = min(99, (Lj.mochila.pensos || 0) + 1); g.hud.toast('Pensos: vão contigo', 'bom'); } }, { nome: 'Soro para o calor', desc: 'Dois minutos a correr sem cansar', preco: n.preco('loja', 300), faz: () => { gesto(g, 'bebe', { coisa: 'agua' }); J.stam = 1; J.energia = max(J.energia || 0, 120); } }, { nome: 'Medir a tensão', desc: 'É de graça', valor: 'Grátis', faz: () => this.trata(s, () => {}, () => g.audio.tone?.(1250, 1250, 0.05, 0.05, 'sine'), J.stam < 0.5 ? ['Acelerado! Vieste a correr?', 'Está alta. Senta e respira.'] : ['Doze-oito. Coração de atleta!', 'Está óptima. Menos sal, mesmo assim.', 'Perfeita. Já a minha, com esta gente…']) }] });
  }
  pesa(s) { const g = this.g, a = this.n.m.perfil?.aspecto?.(), k = a ? round(47 + a.altura * 1.9 + a.largura * 2.2 + a.forca * 1.4 + (a.corpo ? 0 : 7)) : 68; g.audio.tone?.(900, 900, 0.08, 0.05, 'sine'); g.hud.toast(`${k} quilos, já com o telemóvel no bolso`); void s; }

  // ---------- Cabelo ----------
  precoCabelo(l) { return l.homem ? 800 : l.placa === 31 ? 1500 : 1200; }
  async cabelo(s, l) {
    const g = this.g, n = this.n, P = n.m.perfil, v = n.preco('servico', this.precoCabelo(l)), e = s.e; if (!P || g.cut || n.act) return; if (!n.tem(v)) { this.fala(s, ['Sem kumbu não há tesoura.', 'Junta mais um bocado e vem.']); return; } const r = await P.cabeleireiro(!!l.homem); if (n.dentro !== s) return; if (!r) { this.fala(s, ['Pensa com calma. Eu espero.', 'Gostas como está? Eu também.']); return; } if (!n.paga(v, l.homem ? 'Corte' : 'Cabelo')) return; let feito = false; const aplica = () => { if (!feito) { feito = true; P.muda(r); } }, casa = e && [e.pos.x, e.pos.z, e.yaw], [x, z, yaw] = s.lug;
    await this.cena(s, { nome: 'cabelo', lug: s.lug, baixa: 0.42, cam: [x - 0.1, 1.18, z, -0.62, 1.1, 1.75, 1.5], fov: 44, antes: () => { if (e && !e.gone) { e.pos.x = s.O.x + x + 0.74; e.pos.z = s.O.z + z + 0.04; e.yaw = yaw; e.gesto?.(POSE.trabalha, 1e9); } },
      corre: async S => { const som = l.homem ? () => g.audio.trecho?.('e_electrico', 0.35, 1.6, 1.6, 0.5) : () => { g.audio.ruido?.('o_tique', 0.35, 0, 1.3); g.audio.ruido?.('o_tique', 0.3, 0.1, 1.2); }; this.fala(s, ['Não mexas a cabeça…', 'Fica {quieta|quieto}, que está a ficar lindo.', 'E então, novidades da banda?'], 2.6); for (let i = 0; i < 6; i++) { som(); if (!await S.espera(0.45)) return; } g.fade(1); await pausa(420); aplica(); g.fade(0); g.audio.success?.(); this.fala(s, ['Olha ao espelho. Diz lá se não!', 'Agora sim. Vão perguntar quem foi.', 'Pronto! Até a rua vai parar.'], 3); await S.espera(2.8); }, depois: () => { if (e && casa && !e.gone) { [e.pos.x, e.pos.z, e.yaw] = casa; } } }); aplica();
  }

  // ---------- Roupa ----------
  roupa(s, l) {
    const g = this.g, n = this.n, P = n.m.perfil, POR = leve(g.Q) ? 8 : 12, EX = ['cima', 'baixo', 'pes', 'conjunto']; let parte = '', pag = 0; if (!P) return;
    n.painel({ titulo: l.nome, sub: 'Toca numa peça para a ver em ti', classe: 'largo', constroi: (corpo, h) => {
      const T = P.roupas.filter(q => l.tem.includes(q.loja)), de = (q, id) => !id || (id === 'extras' ? !EX.includes(q.parte) : q.parte === id), L = T.filter(q => de(q, parte)), F = el('div', 'sv-filtro'), G = el('div', 'sv-roupa'), pg = ceil(L.length / POR);
      for (const [id, t] of [['', 'Tudo'], ['conjunto', 'Conjuntos'], ['cima', 'Cima'], ['baixo', 'Baixo'], ['pes', 'Calçado'], ['extras', 'Adereços']]) { if (!T.some(q => de(q, id))) continue; const b = el('button', id === parte ? 'sim' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', id === parte); b.onclick = () => { parte = id; pag = 0; g.audio.ui?.(0); h.refaz(); }; F.append(b); }
      for (const q of L.slice(pag * POR, (pag + 1) * POR)) { const b = el('button', 'sv-peca'), c = el('canvas'); b.type = 'button'; c.width = c.height = 192; b.append(c, el('strong', '', q.nome), el('em', '', P.tem(q.id) ? 'É tua' : fmtKz(n.preco('roupa', q.preco)))); b.onclick = () => this.peca(q, s); G.append(b); P.foto(c, q.id); } corpo.append(F, G);
      if (pg > 1) { const N = el('div', 'sv-paginas'), b = (t, d) => { const x = el('button', '', t); x.type = 'button'; x.disabled = pag + d < 0 || pag + d >= pg; x.onclick = () => { pag += d; g.audio.ui?.(0); h.refaz(); h.corpo.scrollTop = 0; }; return x; }; N.append(b('Anterior', -1), el('span', '', `${pag + 1} de ${pg}`), b('Seguinte', 1)); corpo.append(N); }
    } });
  }
  peca(q, s) {
    const g = this.g, n = this.n, P = n.m.perfil, v = n.preco('roupa', q.preco), diz = L => this.fala(s, L); n.painel({ titulo: q.nome, sub: () => (P.tem(q.id) ? 'Já é tua, em todas as cores' : `${fmtKz(v)} · fica tua em todas as cores`), constroi: (fora, h) => { const c = el('canvas', 'sv-grande'), lado = el('div', 'sv-lado'), corpo = el('div'); c.width = c.height = 288; lado.append(c, corpo); fora.append(lado); P.foto(c, q.id, 'corpo', 288); const veste = () => { P.veste(q.id); n.fechaPilha(); diz(['Assenta-te que nem uma luva.', 'Isso sim! Vai com tudo.', 'Foi feita para ti.']); }; if (P.tem(q.id)) corpo.append(n.linha({ nome: 'Vestir agora', valor: '', faz: veste }, h)); else corpo.append(n.linha({ nome: 'Comprar e vestir', preco: v, faz: () => { P.da(q.id, true); veste(); g.hud.toast(`${q.nome}: é tua`, 'bom'); } }, h), n.linha({ nome: 'Comprar e levar no saco', preco: v, faz: () => { P.da(q.id); g.save(); } }, h)); } });
  }
  async prova(s) { const n = this.n, P = n.m.perfil; if (!P || this.g.cut || n.act) return; const r = await P.provador(v => n.preco('roupa', v)); if (n.dentro === s) this.fala(s, r ? ['Essa ficou-te mesmo bem!', 'Já podes ir a um casamento.', 'Vão perguntar onde compraste.'] : ['Volta quando chegar o fardo novo.', 'Sem pressa. A roupa não foge.']); }

  // ---------- O carro que ficou à porta ----------
  carro(s, l) {
    const g = this.g, n = this.n, v = n.m.gente?.jogos?.meuCarro(l.x, l.z, 36), a = g.audio, chave = i => { a.golpe?.('chapa', 0.35, g.player.pos.x, g.player.pos.y + 1, g.player.pos.z); a.ruido?.('o_chave', 0.4); }, agua = () => a.ruido?.('o_verte', 0.3), duas = !!v && !v.S.roof && !v.asp?.tem?.('fe'); if (!v) { this.fala(s, ['Não vejo o teu carro. Encosta aí à porta.', 'Traz o carro até à porta e a gente trata.']); return; }
    const U = v.mat?.userData, sujo = U?.uDirt?.value || 0, custo = () => n.preco('oficina', round((100 - v.health) * 22 + v.dents * 60)), quieto = f => { if (v.removed || v.dead) return; f(); }, limpa = t => { if (g.police.level && !g.police.sees) g.police.clearAll(t); };
    const I = { lava: { nome: 'Lavar', desc: sujo < 0.08 ? 'Já está a brilhar' : 'Espuma, água e pano', preco: sujo < 0.08 ? 0 : n.preco('servico', l.lava ? 400 : 600), ok: sujo >= 0.08, valor: '—', faz: () => this.trata(s, () => quieto(() => { U.uDirt.value = 0; g.stats.lavagens = (g.stats.lavagens || 0) + 1; }), agua, ['Está um espelho. Vai lá ver.', 'Agora só falta não chover.']) }, repara: { nome: 'Reparar', desc: custo() ? 'Chapa, vidros e motor como novos' : 'Está impecável', preco: custo(), ok: custo() > 0, valor: '—', faz: () => this.trata(s, () => quieto(() => { v.repair(); limpa('Ninguém reconhece o carro. As estrelas apagaram-se.'); }), chave, ['Pronto! Está à porta, como novo.', 'Era só um parafuso. Bem… trinta.']) }, pneu: { nome: 'Remendar os pneus', desc: v.furos ? `${v.furos} furado${v.furos > 1 ? 's' : ''}` : 'Estão todos cheios', preco: v.furos ? n.preco('oficina', 400 * v.furos) : 0, ok: v.furos > 0, valor: '—', faz: () => this.trata(s, () => quieto(() => v.remenda()), chave, ['Cheios e remendados. Foge dos buracos!', 'Tinha lá um prego do tamanho do dedo.']) }, nitro: { nome: 'Encher o nitro', desc: `Carga ${round((v.nitro || 0) * 100)} %`, preco: n.preco('pecas', 900), ok: v.nitro < 0.98 && !duas, faz: () => this.trata(s, () => quieto(() => { v.nitro = 1; }), () => a.ruido?.('m_ar', 0.3), ['Vai com juízo.', 'Isso agora voa. Cuidado na Marginal.']) }, afina: { nome: 'Afinar o motor', desc: `Potência ${round((v.tune || 1) * 100)} %`, preco: n.preco('pecas', 6500), ok: v.tune < 1.59 && !v.S.pedal, faz: () => this.trata(s, () => quieto(() => { v.tune = min(1.6, v.tune + 0.15); }), chave, ['Ouve só esse ronco!', 'Ficou bravo. Segura o volante.']) }, pinta: { nome: 'Pintar', desc: `Doze cores · ${fmtKz(n.preco('pecas', 1200))}`, valor: 'Escolher', fica: true, ok: !!v.paint && !v.S.police, faz: () => { n.menu({ titulo: 'Pintar', sub: 'A cor nova seca num instante', colunas: 2, itens: CORES_CARRO.map(([nome, c]) => ({ nome, cor: c, preco: n.preco('pecas', 1200), faz: () => { n.fechaPilha(); this.trata(s, () => quieto(() => { v.paint(c); limpa('Cor nova, vida nova. As estrelas apagaram-se.'); }), () => a.ruido?.('m_ar', 0.35), ['Não encostes, que ainda pega!', 'Essa cor vê-se da Ilha.']); } })) }); } } };
    const O = l.lava ? ['lava', 'pinta', 'repara', 'pneu'] : l.placa === 45 ? ['afina', 'nitro', 'repara', 'pinta', 'pneu', 'lava'] : ['pneu', 'repara', 'nitro', 'afina', 'lava']; n.menu({ titulo: l.nome, sub: `${v.S.nome} · está ali à porta`, itens: () => O.map(k => I[k]) });
  }

  // ---------- Hotel ----------
  async quarto(s, l) {
    const g = this.g, n = this.n, J = g.player, K = n.m.casas, C = !!g.comum?.on; if (g.police.level) { g.hud.toast('Com a polícia atrás ninguém dorme', 'alerta'); return; } if (g.cut || n.act) return; const h0 = g.sky.hour, ate = H => (H - h0 + 24) % 24 || 24, cheio = n.preco('hotel', 3500), meio = n.preco('hotel', 1200); let h = 0;
    await n.menu({ titulo: l.nome, sub: `São ${g.sky.clock}. Quarto com ventoinha e vista para o quintal`, itens: C ? [{ nome: 'Quarto para dormir', desc: 'Acordas com a vida cheia. Online a hora é de todos e não salta', preco: cheio, faz: () => { h = 7; } }, { nome: 'Uma soneca', desc: 'Duas horas na cama fresca', preco: meio, faz: () => { h = 2; } }] : [{ nome: 'Até de manhã', desc: `Acordam-te às 6h00 · ${round(ate(6))} h`, preco: cheio, faz: () => { h = ate(6); } }, { nome: 'Uma soneca', desc: 'Duas horas na cama fresca', preco: meio, faz: () => { h = 2; } }, { nome: 'Até à noite', desc: `Acordam-te às 19h00 · ${round(ate(19))} h`, preco: cheio, faz: () => { h = ate(19); } }] }).espera; if (!h || g.dying || n.dentro !== s) return;
    this.fala(s, ['Quarto sete. A chave faz jeito para a esquerda.', 'Sobe, que já lá está a toalha.'], 1.8); await n.espera(1.3); g.cut = true; g.fade(1); await pausa(500); try { g.audio.porta?.('elevador'); await pausa(1300); if (g.sky.avanca(h)) { K.h0 = g.sky.hour; K.conta(h); } J.health = 100; J.dmg = 0; J.stam = 1; J.energia = h > 4 ? 120 : 45; g.stats.noites = (g.stats.noites || 0) + 1; g.hud.diz(n.nome(), pick(['Que cama! Quase não dava por mim.', 'O vizinho do lado ressona a sério.', 'Sonhei que o elevador falava.'])); await pausa(1500); } finally { if (!g.dying) { g.cut = false; g.fade(0); } }
    g.hud.banner(g.sky.clock, h > 4 ? 'Corpo descansado: vida cheia e mais fôlego' : 'Uma soneca faz milagres', 'bom'); g.save(); n.avisa('dormiu', 'hotel', h); this.fala(s, ['Dormiste bem? O café é na esquina.', 'A chave, se faz favor. [Obrigada|Obrigado]!']);
  }

  // ---------- Telemóveis ----------
  telefone(s, l) {
    const g = this.g, n = this.n, v = n.preco('servico', 600), it = (meu, L, i, poe) => ({ nome: L[i][0], activo: meu.sel === i, ...(meu.tem.has(i) ? { valor: meu.sel === i ? 'A uso' : 'É tua' } : { preco: v }), fica: true, faz: () => { meu.tem.add(i); poe(i); g.save(); } });
    n.menu({ titulo: l.nome, sub: 'Dá cara nova ao teu telemóvel', itens: () => [{ nome: 'Capas', desc: `${CAPAS.length} cores. A tua é: ${CAPAS[this.capa][0].toLowerCase()}`, valor: 'Escolher', fica: true, faz: () => { n.menu({ titulo: 'Capas', sub: 'Vê-se logo quando abres o telemóvel', colunas: 2, itens: () => CAPAS.map((c, i) => ({ ...it({ tem: this.capas, sel: this.capa }, CAPAS, i, k => { this.capa = k; this.poeCapa(); this.fala(s, ['Ficou outra coisa!', 'Essa cor não se perde no sofá.']); }), cor: c[1] })) }); } }, { nome: 'Toques', desc: `O teu é: ${TOQUES[this.toque][0].toLowerCase()}`, valor: 'Escolher', fica: true, faz: () => { n.menu({ titulo: 'Toques', sub: 'Toca-se ao escolher', itens: () => TOQUES.map((c, i) => ({ ...it({ tem: this.toques, sel: this.toque }, TOQUES, i, k => { this.toque = k; if (!this.toca(k)) for (const [f, q] of [[784, 0], [988, 0.13], [784, 0.26], [1175, 0.39]]) q || g.audio.toca?.('u_telefone', { v: 0.45 }); }), ...(this.toques.has(i) && this.toque !== i ? { valor: 'É teu' } : {}) })) }); } }] });
  }

  // ---------- Livros ----------
  livros(s, l) {
    const n = this.n, v = n.preco('loja', 300); n.menu({ titulo: l.nome, sub: () => (this.lidos.size ? `Já leste ${this.lidos.size} de ${LIVROS.length}` : 'Livrinhos de Angola, três páginas cada um'), itens: () => LIVROS.map((q, i) => ({ nome: q.t, desc: q.a, fica: true, ...(this.meus.has(i) ? { valor: this.lidos.has(i) ? 'Ler outra vez' : 'Ler' } : { preco: v }), faz: () => { this.meus.add(i); this.g.save(); this.le(i, s); } })) });
  }
  le(i, s) {
    const g = this.g, n = this.n, q = LIVROS[i]; let p = 0; n.painel({ titulo: q.t, sub: () => `${q.a} · página ${p + 1} de ${q.p.length}`, classe: 'sv-livro', constroi: (corpo, h) => { corpo.append(el('p', '', q.p[p])); const N = el('div', 'sv-paginas'), b = (t, d) => { const x = el('button', '', t); x.type = 'button'; x.disabled = p + d < 0 || p + d >= q.p.length; x.onclick = () => { p += d; g.audio.ruido?.('o_papel', 0.4); h.refaz(); if (p === q.p.length - 1) this.lido(i, s); }; return x; }; N.append(b('Página anterior', -1), b('Virar a página', 1)); corpo.append(N); } });
  }
  lido(i, s) { const n = this.n, g = this.g; if (this.lidos.has(i)) return; this.lidos.add(i); g.stats.livros = (g.stats.livros || 0) + 1; if (this.lidos.size === LIVROS.length && !this.premio) { this.premio = 1; n.daqui(0.6, () => { n.recebe(3000, 'Leste a estante toda'); g.hud.banner('CABEÇA CHEIA', `${LIVROS.length} livros lidos`, 'bom'); this.fala(s, ['Leste tudo? Leva isto, que mereces!']); }); } g.save(); }
  async senta_ler(s, l) {
    const n = this.n, [x, z] = s.lug; void l; await this.cena(s, { nome: 'leitura', lug: s.lug, pose: POSE.le, na: 'livro', cam: [x, 1.02, z - 0.3, 1, 0.55, 1.75, 1.55], fov: 48, corre: async S => { await S.espera(0.7); if (!S.vivo) return; const m = n.menu({ titulo: 'Os teus livros', sub: 'Que história vai ser?', vivo: true, itens: () => LIVROS.map((q, i) => ({ nome: q.t, desc: q.a, valor: this.lidos.has(i) ? 'Lido' : '', fica: true, i, faz: () => this.le(i, s) })).filter(q => this.meus.has(q.i)) }); await m.espera; await S.espera(0.4); } });
  }

  // ---------- Banco ----------
  juros() { const d = this.dia, k = clamp(d - this.kd, 0, 30); let j = 0; for (let i = 0; i < k; i++) j += min(JURO_MAX, floor((this.kz + j) * JURO)); this.kd = d; j = min(j, TECTO - this.kz); this.kz += max(0, j); return max(0, j); }
  mexe(v) { const g = this.g, J = g.player; v = v > 0 ? min(v, J.money, TECTO - this.kz) : -min(-v, this.kz); if (!v) return; J.money -= v; this.kz += v; this.n.m.telemovel?.anota?.(-v, v > 0 ? 'Guardado no banco' : 'Levantado do banco'); g.audio.ui?.(1); g.audio.burst?.(0.16, 3400, 2200, 0.05, 'highpass'); g.save(); }
  // Ao balcão vê-se o dinheiro passar de mão em mão e depois a conversa continua
  async aoBalcao(s, l, v) { v = v > 0 ? min(v, this.g.player.money, TECTO - this.kz) : -min(-v, this.kz); if (!v) return; const bem = await atende(this.g, s, s.e, v, () => this.mexe(v)); if (!bem || this.n.dentro !== s) return; this.fala(s, v > 0 ? ['Está guardado. Mais alguma coisa?', 'Contado e certo. Que mais?'] : ['Confere, se faz favor. Mais alguma coisa?', 'Aqui tens. Que mais?']); await this.n.espera(0.35); if (this.n.dentro === s && !this.g.menuOpen && !this.n.act && !this.g.missions.run) this.banco(s, l, false, true); }
  banco(s, l, maq, outra) {
    const g = this.g, n = this.n, j = this.juros(), J = g.player, V_ = [1000, 5000, 20000]; if (j) g.hud.toast(`Juros: +${fmtKz(j)}`, 'bom'); if (!maq && !outra) this.fala(s, ['É para guardar ou para levantar?', 'Ora diga. Quer dizer… diz.']); const fica = !!maq, faz = v => maq ? this.mexe(v) : this.aoBalcao(s, l, v);
    n.menu({ titulo: maq ? 'Caixa automática' : l.nome, sub: () => `No banco: ${fmtKz(this.kz)} · Contigo: ${fmtKz(J.money)}`, colunas: 2, itens: () => [{ titulo: 'Guardar' }, ...V_.map(v => ({ nome: fmtKz(v), ok: J.money >= v && this.kz + v <= TECTO, valor: '', fica, faz: () => faz(v) })), { nome: 'Tudo', valor: '', ok: J.money > 0 && this.kz < TECTO, fica, faz: () => faz(J.money) }, { titulo: 'Levantar' }, ...V_.map(v => ({ nome: fmtKz(v), ok: this.kz >= v, valor: '', fica, faz: () => faz(-v) })), { nome: 'Tudo', valor: '', ok: this.kz > 0, fica, faz: () => faz(-this.kz) }, { titulo: 'O que está no banco ninguém te tira na rua, e rende um bocadinho por dia.' }] });
  }

  // ---------- Ginásio ----------
  ginasio(s, l) { const f = this.folego, n = this.n; n.menu({ titulo: l.nome, sub: f ? `A tua forma: ${f.toFixed(1).replace('.', ',').replace(',0', '')} em ${FORMA}` : 'Ainda não começaste a treinar', vazio: '', itens: [{ nome: 'Levantar pesos', desc: 'Uma vez por dia conta', valor: this.tr.pesos === this.dia ? 'Feito hoje' : '', faz: () => this.treina(s, 'pesos') }, { nome: 'Bater no saco', desc: 'Uma vez por dia conta', valor: this.tr.saco === this.dia ? 'Feito hoje' : '', faz: () => this.treina(s, 'saco') }, { nome: 'Para que serve?', desc: 'Quem treina corre mais tempo sem se cansar. Parar mais de dois dias faz perder.', valor: '', ok: false }] }); }
  async treina(s, tipo) {
    const g = this.g, n = this.n, J = g.player, pesos = tipo === 'pesos', d = this.dia; if (g.cut || n.act) return; if (this.passe !== d) { if (!n.paga(n.preco('servico', 300), 'Treino de hoje')) return; this.passe = d; } const [x, z, yaw] = pesos ? s.pesos : s.bate, H = { y: 0.86, a: 0.86, treme: 0 }, FR = V(), CI = V(0, 1, 0), LE = V(), A = V(), B0 = s.barra; let R = null, esq = false, nota = 0;
    const barra = (b, dt) => { H.y = damp(H.y, H.a, H.a > H.y ? 9 : 5, dt); H.treme = max(0, H.treme - dt); const k = b.root.scale.x, y = b.root.rotation.y, h = (H.y + (H.treme ? sin(g.time * 40) * 0.012 : 0)) * k, alto = clamp((H.y - 0.95) / 0.35, 0, 1), f = (0.2 + 0.1 * (1 - abs(H.y - 1.3) * 1.4)) * k; FR.set(sin(y), 0, cos(y)); LE.set(cos(y), 0, -sin(y)); const P = b.root.position; for (const l of ['E', 'D']) { const q = l === 'E' ? 1 : -1; A.set(P.x + FR.x * f + LE.x * 0.29 * q * k, P.y + h, P.z + FR.z * f + LE.z * 0.29 * q * k); const pal = alto > 0.5 ? FR : V(-FR.x, 0, -FR.z), ded = alto > 0.5 ? V(-FR.x * 0.35, 0.94, -FR.z * 0.35) : V(0, -1, 0); mao(b, l, A, 1, pal, ded, 0.5); } B0.position.set(P.x + FR.x * (f + 0.025 * (alto > 0.5 ? 1 : -1)) - s.O.x + 0, P.y + h - ALTO + 0.01, P.z + FR.z * (f + 0.025) - s.O.z); B0.rotation.y = y; };
    const bem = await this.cena(s, { nome: 'treino', lug: [x, z, yaw], baixa: 0, pose: 0, cam: pesos ? [x, 1.2, z, 1.2, 1.7, 2.9, 1.5] : [x, 1.3, z - 0.4, -1.5, 1, 2.5, 1.6], fov: 46, antes: S => { if (pesos) S.G.apos = barra; }, corre: async S => {
      await S.espera(0.5); R = new Ritmo(g, { teclas: Array.from({ length: pesos ? 10 : 14 }, () => 'E'), bpm: pesos ? 58 : 100, cada: 1, ini: 3, titulo: pesos ? 'Sobe a barra no tempo' : 'Bate no tempo' }); if (pesos) H.a = 1.34; let desce = 0; const lim = g.time + 24; await S.cada(dt => { if (R.fim || g.time > lim) return true; g.hud.prompt(pesos ? '<b>E</b> Levantar' : '<b>E</b> Bater'); const r = R.update(dt); if (pesos && desce && g.time > desce) { H.a = 1.34; desce = 0; } if (r === null) return false;
        if (pesos) { if (r) { H.a = 1.97; desce = g.time + 0.5; g.audio.voz?.('esforco', J.pos.x, J.pos.y + 1.6, J.pos.z); } else { H.a = 1.5; H.treme = 0.4; desce = g.time + 0.35; } g.audio.golpe?.('chapa', 0.12, J.pos.x, J.pos.y + 1, J.pos.z); } else { esq = !esq; J.b.toca(r === 2 ? (esq ? 'gancho' : 'directo') : esq ? 'jab' : 'directo'); n.daqui(0.16, () => { if (!s.bal || n.dentro !== s) return; s.bal[2] += 0.34 + r * 0.2; s.bal[3] += (esq ? 0.16 : -0.16) * (r || 0.4); g.audio.golpe?.('corpo', 0.35 + r * 0.25, J.pos.x, J.pos.y + 1.2, J.pos.z); }); } return false; });
      nota = R.nota; R.fecha(); if (S.vivo) await S.espera(0.7); }, depois: () => { R?.fecha(); if (pesos) { B0.position.set(0.2, 0.2, -1.1); B0.rotation.set(0, 0, 0); } } }); if (!bem) return;
    if (this.tr[tipo] === d) { this.fala(s, nota > 0.5 ? ['Outra vez? Assim é que é. Mas hoje já não conta.', CEDO] : [CEDO]); return; } this.tr[tipo] = d; const f = this.folego, m = 0.15 + nota * 0.45; this.forma = min(FORMA, f + m); this.fd = d; g.stats.treinos = (g.stats.treinos || 0) + 1; J.stam = 1; g.save(); this.fala(s, nota > 0.75 ? ['Isso! Hoje nem parecias tu.', 'Forte! Amanhã levas mais peso.'] : nota > 0.4 ? ['Bom treino. Amanhã há mais.', 'Vai saindo. Não desistas.'] : ['Fora de tempo, mas suaste.', 'O que conta é aparecer.']); g.hud.toast(`Forma: ${this.forma.toFixed(1).replace('.', ',')} em ${FORMA}. Corres mais tempo`, 'bom');
  }

  // ---------- Cinema ----------
  bilhete(s, l) { const n = this.n, v = n.preco('servico', 500); if (n.act || this.g.cut) return; n.menu({ titulo: l.nome, sub: 'Fitas feitas cá, com menos de um minuto', itens: FILMES.map(F => ({ nome: F.t, desc: F.x, preco: v, faz: () => this.filme(s, F) })) }); }
  async filme(s, F) {
    const g = this.g, n = this.n, a = g.audio, [x, z] = s.lug, R = s.sala3.map(f => f.k), C = V(s.O.x - 0.6, ALTO + 2.35, s.O.z - 5.6), leva = leve(g.Q) ? 1 / 12 : 1 / 24, preto = () => s.pano.pinta((c, W, H) => { c.fillStyle = '#11131a'; c.fillRect(0, 0, W, H); }); let t = -1.6, pin = -9; const luz = k => { s.sala3.forEach((f, i) => { f.k = R[i] * k; }); s.escuro = k < 0.5; }, som = q => { const p = [s.O.x - 1.6, ALTO + 1.2, s.O.z + 1.4]; if (q === 'riso' || q === 'claque') a.voz?.(q, ...p); else if (q === 'buzina') { for (const w of [0, 0.22]) { a.toca?.('a_buzina', { v: 0.45, quando: w * 1.6 }); } } else if (q === 'motor') { a.trecho?.('e_carro', 0.3, 0.7, 1.6, 1.5); } else if (q === 'pancada') { a.golpe?.('corpo', 0.5, ...p); } else if (q === 'lama') { a.ruido?.('o_agua', 0.5, 0, 0.7); } else if (q === 'onda' || q === 'agua') { for (let i = 0; i < 3; i++) a.ruido?.('a_onda', 0.35, i * 1.8); } else if (q === 'passo') for (let i = 0; i < 9; i++) a.toca?.('s_alc', { v: 0.3, quando: i * 0.63 }); };
    const fita_ = v => document.body.classList.toggle('sv-fita', v); await this.cena(s, { nome: 'cinema', lug: s.lug, baixa: 0.5, antes: () => fita_(true), olho: (P, A) => { const k = clamp((t - 1) / 3.2, 0, 1), q = k * k * (3 - 2 * k), f = clamp((t - F.d + 0.4) / 1.2, 0, 1), w = q * (1 - f); P.set(s.O.x + x + 0.5 + (-0.6 - x - 0.5) * w, ALTO + 2.05 + 0.28 * w, s.O.z + z + 1.7 + (-1.35 - z - 1.7) * w); A.copy(C); A.y -= 0.3 * (1 - w); return 50 - 9 * w; },
      corre: async S => { let i = 0, j = 0; await S.cada(dt => { t += dt; if (t > F.d + 1.8 || t > 2 && t < F.d - 1 && n.accao('cinema:sai', 'Sair da sala', { d: 0.1, sempre: true })) return true; luz(t < 0 ? clamp(-t / 1.4, 0.06, 1) : t > F.d ? clamp((t - F.d) / 1.2, 0.06, 1) : 0.06); if (t > 0 && t < F.d && t - pin > leva) { pin = t; s.pano.pinta((c, W, H) => fita(F, c, W, H, t)); s.luzP.k = brilho(F, t) * 0.85; } else if (t >= F.d) s.luzP.k = 0; if (i < F.falas.length && t > F.falas[i][0]) { const q = F.falas[i++]; g.hud.say('', q[1], 3.4); } if (j < F.sons.length && t > F.sons[j][0]) som(F.sons[j++][1]); return false; }); g.hud.say(); }, depois: () => { fita_(false); luz(1); s.escuro = false; s.luzP.k = 0; preto(); } });
    if (n.dentro !== s) return; g.stats.fitas = (g.stats.fitas || 0) + 1; this.fala(s, ['Então? Gostaste?', 'Eu choro sempre no fim. De rir.', 'Volta, que há mais fitas.']); g.save();
  }

  // ---------- Discos ----------
  discos(s, l) { const g = this.g, n = this.n; n.menu({ titulo: l.nome, sub: 'O que é que se ouve agora?', itens: () => [...GENEROS.map(G => ({ nome: G.nome, desc: G.txt, cor: G.cor, activo: s.radio?.genero === G.id, valor: s.radio?.genero === G.id ? 'A tocar' : '', faz: () => { if (s.radio) s.radio.genero = G.id; s.musica = G.id; this.fala(s, ['Boa escolha. Ouve isto!', 'Esse aí põe a loja a dançar.', 'Agulha no disco… já está.']); } })), { nome: 'As faixas todas', desc: 'Ouve-as com calma ou junta as tuas', valor: 'Abrir', faz: () => { n.daqui(0.1, () => n.m.musica?.abre()); } }] }); void g; }

  // ---------- Fotografias ----------
  async retrato(s, l) {
    const g = this.g, n = this.n, v = n.preco('servico', 500); let i = -1; if (g.cut || n.act) return; await n.menu({ titulo: l.nome, sub: 'Três poses, vão para o teu álbum. Que fundo queres?', itens: CENARIOS.map(([nome], k) => ({ nome, preco: v, faz: () => { i = k; } })) }).espera; if (i < 0 || n.dentro !== s) return; const [x, z, yaw] = s.posa, O = s.objectiva, P0 = [0, 1, 2, 3, 4, 5].sort(() => random() - 0.5);
    await this.cena(s, { nome: 'retrato', lug: [x, z, yaw], baixa: 0, pose: POSE.foto + P0[0], olho: (P, A) => { P.set(s.O.x + O[0], ALTO + O[1], s.O.z + O[2]); A.set(s.O.x + x, ALTO + 1.12, s.O.z + z); return 41; }, antes: () => { if (s.cen !== i) { s.cen = i; s.cenario.pinta(CENARIOS[i][1]); } }, corre: async S => { for (let k = 0; k < 3; k++) { S.G.pose = POSE.foto + P0[k]; if (k) this.fala(s, ['Outra! Muda a pose.', 'Queixo para cima… assim!', 'Linda luz. Mais uma.'], 1.6); if (!await S.espera(0.9)) return; for (const f of [880, 880, 1320]) { g.audio.tone?.(f, f, 0.07, 0.05, 'sine'); if (!await S.espera(0.38)) return; } n.m.gente.mom.dispara(`${n.nome()} · ${l.nome}`, 3); if (!await S.espera(0.9)) return; } } }); if (n.dentro === s) this.fala(s, ['Ficaram bonitas. Estão no teu álbum.', 'Essa última é para emoldurar.']);
  }
}

export const CSS = `#left,#right{transition:opacity .5s}.sv-fita #left,.sv-fita #right{opacity:0}.sv-filtro{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 14px}.sv-filtro button,.sv-paginas button{font:700 17px/1 var(--ui);color:var(--salt);background:rgba(247,241,227,.09);border:1px solid rgba(247,241,227,.18);border-radius:5px;padding:10px 15px;cursor:pointer}.sv-filtro button.sim{background:var(--lat);border-color:var(--lat);color:#fff}.sv-filtro button:hover,.sv-paginas button:hover:not(:disabled),.sv-filtro button:focus-visible,.sv-paginas button:focus-visible{border-color:var(--foam)}
.sv-roupa{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px}.sv-peca{display:flex;flex-direction:column;align-items:stretch;padding:0 0 9px;background:rgba(247,241,227,.07);border:1px solid rgba(247,241,227,.14);border-radius:6px;color:var(--salt);text-align:left;cursor:pointer;overflow:hidden}.sv-peca:hover,.sv-peca:focus-visible{background:rgba(247,241,227,.15);border-color:var(--foam)}.sv-peca canvas{width:100%;aspect-ratio:1;display:block;background:#27414c}.sv-peca strong{font:700 16px/1.15 var(--ui);padding:8px 10px 2px}.sv-peca em{font:600 15px/1.2 var(--ui);font-style:normal;color:#ffc46b;padding:0 10px}
.sv-lado{display:flex;gap:18px;align-items:center}.sv-lado>div{flex:1;min-width:0}.sv-grande{display:block;flex:none;width:min(288px,46vh,46%);aspect-ratio:1;border-radius:6px;background:#27414c}.sv-paginas{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px;font:600 16px/1 var(--ui)}.sv-paginas button:disabled{opacity:.35;cursor:default}
.sheet.sv-livro{background:#f3ead6;color:#2a2018;text-shadow:none;width:min(600px,100%)}.sv-livro h2{font:700 36px/1.08 Georgia,'Times New Roman',serif;color:#7a2f1f}.sv-livro .sub2{font:italic 16px/1.3 Georgia,serif;color:#6a5a48}.sv-livro .corpo>p{font:400 22px/1.5 Georgia,serif;color:#2a2018;margin:14px 0 6px;min-height:6em}.sv-livro .sv-paginas button{color:#2a2018;background:rgba(42,32,24,.08);border-color:rgba(42,32,24,.25)}.toque .sheet.sv-livro h2{font-size:27px}.toque .sv-livro .corpo>p{font-size:18px;line-height:1.42;min-height:5.6em}.toque .sv-roupa{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}`;
