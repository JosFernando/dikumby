// O ecrã do computador: os mesmos recados do telemóvel, um de cada vez e sempre no canto de cima, com as teclas no lugar dos
// botões. Quem começa vê quatro passos (andar, olhar, seguir as setas, telemóvel) que desaparecem assim que se fazem.
import { wrapAngle } from './util.js';
import { el, rico } from './nucleo.js';
import { Avisos, agora } from './avisos.js';
import { Atalhos } from './atalhos.js';
const $ = s => document.querySelector(s);
// [o que se lê, quanto tempo espera no máximo]
const PASSOS = [['<b>W A S D</b> andar', 16], ['<b>Rato</b> olhar em volta', 9], ['Segue as setas cor de laranja', 12], ['<b>B</b> ver o que há para fazer', 9]], VOLANTE = '<b>W S</b> acelerar e travar <b>A D</b> virar <b>F</b> sair';

export class Ecra extends Avisos {
  constructor(g) {
    super(g); this.atalhos = new Atalhos(g); const H = this.H, placa = H.zona.bind(H), nome = H.vehicle.bind(H); this.zonas = new Map(); this.zT = 0;
    H.toast = (txt, k = '') => this.poe({ txt, k }); H.hint = (h, s = 6) => { if (h) this.poe({ txt: g.input.cm.rotula(h), k: 'dica', p: 1, ja: true, seg: Math.min(s, 7), gr: 'dica' }); }; H.objective = (t, s) => { this.objectivo(t, s); };
    H.vehicle = t => { if (t && !this.modelos.has(t)) { this.modelos.add(t); nome(t); } };
    // A placa do bairro aparece quando se chega a um sítio novo, não a cada esquina
    H.zona = (a, b) => { const T = agora(); if (T < this.calmaAte || T < this.zT || g.missions.run || T - (this.zonas.get(a) ?? -1e9) < 600000) return; this.zonas.set(a, T); this.zT = T + 45000; placa(a, b); };
  }
  dizDica(o) { return this.g.input.cm.rotula(o.txt); }
  chega() { this.zonas.clear(); this.larga(); }
  corre(T, dt, play) { this.atalhos.corre(T, play); if (play) this.passos(this.g.time); }

  // ---------- Primeiros passos ----------
  larga() { this.eP?.remove(); this.eP = null; }
  mostraPasso(txt) { this.larga(); const e = this.eP = el('p', 'passo'); rico(e, this.g.input.cm.rotula(txt)); $('#hud').append(e); }
  passos(T) {
    const g = this.g, p = g.player, t = g.stats.tut ||= {}, v = p.car; if (this.vT) { if (!v || T > this.vT) { this.vT = 0; this.larga(); } else if (this.eP) this.eP.hidden = g.cut || g.menuOpen || !!g.n.falando; return; }
    if (v && v.wheels && !v.remoto && !v.leva && !v.voa && !t.passosC && g.n.act?.nome !== 'corrida') { t.passosC = 1; this.passo = 0; this.ps = null; t.passos = 1; this.mostraPasso(VOLANTE); this.vT = T + 8; return; }
    if (!this.passo) return; const pode = !g.cut && !g.menuOpen && !g.n.falando && !g.n.act && !g.missions.run && !v && !p.emb && !g.n.m.roubos?.activo && p.st === 'foot', S = this.ps ||= { i: -1 }, vai = i => { /* sem setas no chão (guia desligado, ou já lá se está), esse passo salta-se */ if (i === 2 && !g.rumo?.n) i = 3; S.i = i; S.t = T; S.x = p.pos.x; S.z = p.pos.z; S.y = p.cam.yaw; S.s = 0; if (PASSOS[i]) this.mostraPasso(PASSOS[i][0]); else { this.larga(); this.passo = 0; this.ps = null; t.passos = 1; } };
    if (v) { vai(9); return; } if (this.eP) this.eP.hidden = !pode; if (!pode && S.i !== 3) return; if (S.i < 0) { S.ini ??= T; if (T - S.ini > 2.5) vai(0); return; }
    if (!S.i) { if (Math.hypot(p.pos.x - S.x, p.pos.z - S.z) > 2.5) { S.f ??= T + 1; } } else if (S.i === 1) { S.s += Math.abs(wrapAngle(p.cam.yaw - S.y)); S.y = p.cam.yaw; if (S.s > 0.7) S.f ??= T + 0.6; } else if (S.i === 2) { S.d ??= g.rumo.d; if (!g.rumo.n || S.d - g.rumo.d > 7) S.f ??= T + 0.5; } else if (g.menuOpen) S.f ??= T; if (T > (S.f ?? S.t + PASSOS[S.i][1])) { S.f = undefined; vai(S.i + 1); }
  }
}
