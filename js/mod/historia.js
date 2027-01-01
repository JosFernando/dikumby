// Quem toma nota dos nove passos de «Formar família» (js/vida/capitulos.js): vê o que já se fez, paga o que há a pagar e passa o recado da
// Mamã Joaquina. O que fica feito fica feito, mesmo que depois a vida dê voltas: um namoro que acaba não apaga capítulos.
import { CAPS, TOTAL, migra, quantos, rotulo } from '../vida/capitulos.js';
import { fmtKz } from '../util.js';

export default class Historia {
  constructor(g) { const n = g.n; this.g = g; this.n = n; this.F = new Set(); this.novo = 1; this.t = 3; this.calma = 0; n.ouve('comeca', () => { this.t = 3; this.calma = 4; }); for (const k of ['historia', 'casa', 'namoro', 'encontro']) n.ouve(k, () => { this.t = Math.min(this.t, 1); }); }
  feito(i) { return this.F.has(CAPS[i].id); }
  // Já se passou por este capítulo, mesmo sem ter jogado a missão dele (jogos guardados antigos)
  passou(id) { return this.F.has(id); }
  // O prólogo (o assalto e a fuga) saiu do princípio do jogo: só conta para quem já o tinha começado
  get pro() { return !!this.n.m.missoes?.feitas.golpe; }
  get salta() { return !this.pro || !!this.n.m.missoes?.esc.salto; }
  // O capítulo em que se vai (índice); −1 quando já se contou tudo
  get actual() { const L = CAPS.map((c, i) => i).filter(i => !this.feito(i) && (this.pro || !CAPS[i].pro)); return L.find(i => !CAPS[i].pro || !this.salta) ?? L[0] ?? -1; }
  get feitos() { return quantos([...this.F]); }
  rotulo(id) { const i = CAPS.findIndex(c => c.id === id); return i < 0 ? '' : CAPS[i].pro ? 'Formar família · Prólogo' : `${rotulo(i)} de ${TOTAL}`; }
  // Agora dá para dizer alguma coisa sem tapar nada?
  livre() { const { g, n } = this, m = n.m; return g.state === 'play' && !g.missions.run && !n.act && !n.falando && !g.cut && !g.dying && !n.vista && !g.menuOpen && !m.familia?.H && !g.police.level; }
  recado(txt) { this.n.m.telemovel?.mensagem({ de: 'Mamã Joaquina', id: 'joaquina', cor: '#b3203f', letra: 'J', txt }); }

  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1.5; const g = this.g; if (g.state !== 'play') return;
    /* quem já jogava antes de haver capítulos: o que está feito conta, sem prémios nem fila de avisos */ if (this.novo) { this.novo = 0; this.F = new Set(migra(CAPS.filter(c => c.ok(g)).map(c => c.id))); if (this.F.size && this.actual >= 0) { const i = this.actual; this.n.daqui(14, () => { if (this.livre()) g.avisos.poe({ k: 'fone', t: `Formar família: ${CAPS[i].t}`, txt: 'Continuas onde ias. Está no telemóvel, em «O que fazer»' }); }); } g.save(); return; }
    const i = CAPS.findIndex((c, i) => !this.feito(i) && c.ok(g)); if (i < 0) { this.calma = 4; return; } if (!this.livre()) { this.calma = 4; return; } if ((this.calma -= 1.5) > 0) return; this.calma = 5; this.regista(i);
  }
  regista(i) {
    const g = this.g, c = CAPS[i], kz = c.kz || 0; this.F.add(c.id); if (kz) { g.player.money += kz; g.audio.success?.(); g.hud.banner(`${rotulo(i)}: ${c.t}`, `Está feito · +${fmtKz(kz)}`, 'bom'); } /* se o seguinte já está feito, o recado dele é que interessa */ if (c.txt && !CAPS[i + 1]?.ok(g)) this.n.daqui(kz ? 5.5 : 2.5, () => this.recado(c.txt)); this.n.avisa('capitulo', i + 1); if (this.n.m.caminho) this.n.m.caminho.t = 0; g.save();
  }
  guarda() { return this.novo ? undefined : [...this.F]; }
  carrega(o) { this.F = new Set(migra(o)); this.novo = Array.isArray(o) ? 0 : 1; this.t = 3; this.calma = 4; }
}
