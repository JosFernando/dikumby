// A noite de Luanda: Clube Maresia, rodas de rua e batalhas, balcões, pratos e petiscos. As peças estão em js/noite/*.
import { POSE } from '../gente/poses.js';
import { PES, CIMA } from '../perfil/aspecto.js';
import { CSS_DANCA } from '../noite/danca.js';
import { dancar, aPar, qualNota } from '../noite/sessao.js';
import { Clube } from '../noite/clube.js';
import { Batalha, Rodas } from '../noite/rivais.js';
import { Copos } from '../noite/copos.js';
import { Mesa, PRATOS, CSS_SABORES } from '../noite/pratos.js';
const { min, max, floor, sqrt, round, PI } = Math, num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? max(a, min(b, v)) : d;

export default class {
  constructor(g) {
    this.g = g; const n = g.n; n.estilo('noite', CSS_DANCA + CSS_SABORES); this.xp = 0; this.estima = {}; this.copos = new Copos(this); this.batalha = new Batalha(this); this.rodas = new Rodas(this); this.mesa = new Mesa(this); this.clube = new Clube(this); this.praia();
    n.ouve('entrouCarro', () => { if (this.copos.grau && g.time > (this.avisou || 0)) { this.avisou = g.time + 60; g.hud.toast('Bebeste: o carro foge-te e o balão apita. Chama um táxi.', 'alerta'); } });
  }
  // De quem começa (1) a quem manda na pista (5)
  get nivel() { return min(5, 1 + floor(sqrt(this.xp / 1.6))); }
  ola() { const h = this.g.sky.hour; return h >= 19 || h < 5 ? 'Boa noite.' : h < 12 ? 'Bom dia.' : 'Boa tarde.'; }
  // O que a porta do clube não deixa passar, ou null
  sapato(a) { const p = PES[a.pes]?.id, c = CIMA[a.cima]?.id; return p === 'chinelos' ? 'Chinelos' : p === 'descalco' ? 'De pé descalço' : c === 'banho' ? 'De roupa de praia' : c === 'nu' ? 'De tronco nu' : null; }
  dancou(res) { const a = this.nivel; if (res.nota > 0.5) this.g.n.m.gente?.reac.foi('danca'); this.xp += max(0, res.nota); if (this.nivel > a) this.g.n.daqui(3, () => this.g.hud.toast(`Subiste para o nível ${this.nivel} de dança: tens passos novos.`, 'bom')); this.g.save?.(); }
  fecho(res, txt, vale) { const g = this.g, [, t, d] = qualNota(res.nota), k = res.nota > 0.4 ? round(res.nota * vale / 50) * 50 : 0; g.audio.success?.(); g.hud.banner(t.toUpperCase(), `${round(res.nota * 100)} % no tempo · série de ${res.maior}`, 'bom'); g.hud.toast(d); if (k) g.n.ganha(k, txt); this.dancou(res); }
  // Dançar com quem se encontra na rua: devolve null se não aconteceu, senão se correu bem
  async comPessoa(e) {
    const g = this.g, n = g.n, G = n.m.gente, J = g.player, p = G.pes.de(e), m = n.m.musica?.batida?.(), gen = m?.forca > 0 && m.genero || (p.idade === 'jovem' ? 'kuduro' : 'kizomba'), nv = min(3, this.nivel), res = /kizomba|semba|rebita|tarraxinha/.test(gen) ? await aPar(g, e, { genero: gen, nivel: nv, voltas: 5 }) : await dancar(g, { x: (J.pos.x + e.pos.x) / 2, z: (J.pos.z + e.pos.z) / 2, y: e.pos.y, genero: gen, titulo: 'À vez', voltas: 6, nivel: nv, rival: { e, nome: p.sabe ? G.pes.chama(p, false) : 'a outra pessoa', habil: 0.66 } }); if (!res || res.saiu || e.gone) return null; this.dancou(res); return res.nota > 0.45; }
  // Bar Mô Kamba, na areia da Ilha: quem serve, quem está ao balcão e a música baixa
  praia() {
    const g = this.g, n = g.n, b = g.city.bares?.[0]; if (!b) return; const aberto = () => g.sky.hour >= 11 || g.sky.hour < 3, x = b.x, z = b.z; n.lugar({ id: 'mokamba', x: b.balcao[0], z, y: b.y, r: 2.8, nome: 'Bar Mô Kamba', texto: 'Pedir ao balcão · Bar Mô Kamba', quando: aberto, marca: { letra: '♪', cor: '#0b6f86', longe: 500 }, faz: () => this.copos.balcao({ titulo: 'Bar Mô Kamba', quem: 'Kota Filó', comida: () => this.petiscos() }) });
    const G = n.m.gente?.grupo?.({ id: 'mokamba', x, z, y: b.y, raio: 6, pose: 'conversa', quando: aberto, lugares: [[x + 2.8, b.y, z + 0.3, -PI / 2, 'mama4', 2], [x + 2.8, b.y, z - 1.7, -PI / 2, 'praia2', 1], [x - 0.6, b.y, z - 3.4, 0.5, 'praia1', 0], [x - 0.1, b.y, z - 2.6, PI + 0.5, 'jov4', 3], [x - 3.2, b.y, z + 3.1, 2.2, 'praia3', 4], [x - 2.4, b.y, z + 2.5, -0.9, 'jov7', 5]] }); if (G) [POSE.balcao, POSE.fogao, POSE.brinde, POSE.bebe, POSE.conversa, POSE.ri].forEach((k, i) => { G.g[i].kk = k; });
    n.m.musica?.coluna({ id: 'mokamba', x: x + 3.6, y: b.y + 1.8, z: z - 2.4, genero: 'semba', raio: 46, volume: 0.8, quando: aberto });
  }
  petiscos() { const n = this.g.n, M = this.mesa; return PRATOS.filter(p => p.casas.includes('e')).map(p => { const k = n.preco('comida', p.preco); return { nome: p.nome, desc: M.ha(p) ? p.txt : M.quando(p), valor: k.toLocaleString('pt-PT') + ' Kz', ok: M.ha(p) && n.tem(k), faz: () => { if (n.paga(k, p.nome)) M.come(p); } }; }); }
  antes(dt) { this.copos.antes(dt); }
  update(dt) { this.rodas.update(dt); this.mesa.update(dt); }
  depois(dt) { this.copos.depois(dt); }
  guarda() { return { x: +this.xp.toFixed(2), v: +this.copos.v.toFixed(2), b: this.batalha.g_, e: this.estima, s: this.mesa.prov, p: this.mesa.premio }; }
  carrega(o) { const L = (q, m) => Object.fromEntries(Object.entries(q && typeof q === 'object' ? q : {}).filter(([k, v]) => /^[a-z]{2,14}$/.test(k) && typeof v === 'number' && v > 0).slice(0, 60).map(([k, v]) => [k, min(m, v)])); o ||= {}; this.xp = num(o.x, 0, 1e4, 0); this.copos.v = num(o.v, 0, 4.5, 0); this.copos.h = null; this.copos.k = 0; this.batalha.g_ = L(o.b, 999); this.estima = L(o.e, 20); this.mesa.prov = L(o.s, 9999); this.mesa.premio = floor(num(o.p, 0, 4, 0)); this.clube.vip = this.batalha.vez > 4; this.clube.senha = 0; this.clube.pago = 0; if (this.rodas.r) this.rodas.fecha(); }
}
