// Dicas de comandos, de tempos a tempos: uma linha pequena no canto onde se lê tudo o resto (js/avisos.js), uns segundos, e só quando não há
// mais nada para ler nem para fazer. Cada uma vem quando serve (ao volante, de noite, com um cão…), poucas vezes, e nunca a quem já usa esse
// comando. Aqui também se ligam e desligam as setas do caminho (js/rumo.js): com uma tecla ou, no telemóvel, no botão ao lado do objectivo.
import { U } from '../materials.js';
const $ = s => document.querySelector(s), { min } = Math;
// [nome, o que mostra que já se sabe, quando serve, no computador, no telemóvel, também a meio de uma missão?]. A mais precisa primeiro
const L = [
  ['passos', 'Slash', c => c.passos, '<b>Traço</b> mostra os passos todos do que estás a fazer', 'Toca no objectivo, em cima: vês os passos todos', 1],
  ['setas', 'setas', c => c.setas, '<b>Ponto</b> esconde ou mostra as setas', 'Setas a mais? Toca no objectivo, em cima', 1],
  ['fazer', 'fone', c => c.pe || c.roda, '<b>B</b> o que há para fazer e «Ir já para lá»', '<b>Telemóvel</b>: o que há para fazer'],
  ['correr', 'corre', c => c.pe, '<b>Shift</b> correr', 'Manípulo até ao fim: corre'],
  ['trepar', 'p:Space', c => c.pe, '<b>Espaço</b> salta e trepa muros', '<b>Saltar</b> em frente a um muro: trepa'],
  ['mapa', 'mapa', c => c.pe || c.roda, '<b>M</b> mapa: um clique marca o destino', 'Toca no mapa do canto e marca um destino', 1],
  ['nitro', 'r:ShiftLeft', c => c.roda, '<b>Shift</b> nitro, com a barra cheia', '<b>Nitro</b>: aparece por cima do acelerador'],
  ['quem', 'quem', c => c.malta, '<b>K</b> quem está na cidade e os eventos', 'Toca no número ao pé do kumbu: vês quem cá está'],
  ['gestos', 'p:KeyV', c => c.pe, '<b>V</b> gestos, danças, sentar e deitar', '<b>Mais</b>: gestos, sentar, deitar e música'],
  ['mao', 'r:Space', c => c.roda, '<b>Espaço</b> travão de mão, para derrapar', ''],
  ['camara', 'p:ControlLeft', c => c.pe, '<b>Ctrl</b> prende a câmara à tua frente', 'O cadeado azul prende a câmara'],
  ['radio', 'r:KeyR', c => c.roda, '<b>R</b> muda a estação do rádio', '<b>Mais</b> e <b>Rádio</b>: muda a estação'],
  ['lanterna', 'p:KeyL', c => c.pe && c.noite, '<b>L</b> lanterna do telemóvel', '<b>Lanterna</b>: por cima dos botões'],
  ['luzes', 'r:KeyL', c => c.roda && c.noite && !c.v.lightsOn, '<b>L</b> acende os faróis', '<b>Mais</b> e <b>Luzes</b>: acende os faróis'],
  ['cao', 'p:KeyI', c => c.pe && c.cao, '<b>I</b> chama o teu cão; a segurar, dá ordens', 'Segura <b>Cão</b> para lhe dares ordens'],
  ['capota', 'r:KeyO', c => c.roda && c.capota, '<b>O</b> abre e fecha a capota', '<b>Mais</b> e <b>Capota</b>: anda a céu aberto'],
  ['leva', 'p:Tab', c => c.pe, '<b>Tab</b> o que levas na mão', ''],
  ['atira', '', c => c.roda, '<b>F</b> em andamento atira-te para fora', 'Em andamento, segura <b>Sair</b> para te atirares'],
  ['musica', 'KeyU', c => c.pe, '<b>U</b> põe kuduro, semba ou kizomba', '<b>Mais</b> e <b>Música</b>: kuduro, semba, kizomba'],
  ['vista', 'KeyC', c => c.pe || c.roda, '<b>C</b> muda a vista', '<b>Mais</b> e <b>Vista</b>: muda a câmara'],
  ['buzina', 'r:KeyH', c => c.roda, '<b>H</b> buzina: quem está à frente desvia-se', ''],
  ['fundo', 'a:KeyZ', c => c.agua, '<b>Z</b> mergulha', '<b>Mergulhar</b> leva-te ao fundo'],
];
// Segundos até à primeira e entre uma e a seguinte: no telemóvel, ainda mais espaçadas
const RITMO = { pc: [70, 100, 130, 180, 260], tel: [85, 140, 200, 280, 400] };

export default class Lembretes {
  constructor(g) {
    this.g = g; this.t = 0; this.q = 0; this.vez = 0; this.run = null; g.n.ouve('comeca', () => { this.vez = 0; this.t = this.ritmo(); this.run = null; });
    const viu = c => { if (g.state !== 'play' || g.menuOpen || !c) return; const p = g.player, m = p.car ? 'r:' : p.swim ? 'a:' : 'p:'; this.viu(c); this.viu(m + c); }; addEventListener('keydown', e => { if (!e.repeat && !e.target?.closest?.('input,select,textarea')) viu(e.code); }); addEventListener('pointerdown', e => viu(e.target?.closest?.('[data-k]')?.dataset.k), true);
  }
  ritmo() { const R = RITMO[this.g.tel ? 'tel' : 'pc']; return R[min(this.vez, R.length - 1)] * 1000; }
  // O que esta pessoa já mostrou saber: à segunda vez, a dica deixa de fazer falta
  viu(c) { const S = this.g.stats.sabe ||= {}; if ((S[c] || 0) < 2) S[c] = (S[c] || 0) + 1; }
  // Em cada passo do jogo: a tecla das setas e quem já corre
  update(dt) { const g = this.g, I = g.input; if (I.hit.Slash) { I.hit.Slash = 0; if (!g.menuOpen && !g.cut && !g.n.falando) g.avisos.verPassos(); } if (I.hit.Period) { I.hit.Period = 0; if (!g.cut && !g.n.falando) g.rumo?.liga(); } if (!g.player.car && I.run && g.player.speed > 4) { this.c = (this.c || 0) + dt; if (this.c > 2) { this.c = 0; this.viu('corre'); } } }
  contexto() { const g = this.g, p = g.player, v = p.car, m = g.n.m; return { g, v, pe: !v && p.st === 'foot' && !p.swim && !g.dentro, roda: !!v?.wheels && !p.alheio && !v.remoto && !v.leva && !v.voa, agua: !v && p.swim, noite: U.uNight.value > 0.6, passos: g.avisos.K > 1 && !g.avisos.ob.hidden, setas: !!g.rumo && (g.rumo.on ? g.rumo.n > 0 : !!g.goal), malta: g.rede.on && g.rede.amigos.size > 0, cao: !!g.dogs?.meu, capota: !!m.capota?.meu?.() }; }
  escolhe() {
    const g = this.g, c = this.contexto(), V = g.stats.lemb ||= {}, S = g.stats.sabe ||= {}, tel = !!g.tel, max = tel ? 2 : 3; let r = null, k = 1e9;
    for (const o of L) { const n = V[o[0]] || 0; if (!o[tel ? 4 : 3] || (g.missions.run && !o[5]) || n >= max + (o[0] === 'setas' ? 1 : 0) || n >= k || (S[o[1]] || 0) > 1 || !o[2](c)) continue; r = o; k = n; } return r;
  }
  // Nada para ler, ninguém à luta, sem polícia atrás, sem trabalho entre mãos e, ao volante, devagar
  calma(A) { const g = this.g, p = g.player; return !A.A && !A.Q.length && performance.now() > A.calmaAte && !A.tapa({ p: 0 }) && !g.menuOpen && !g.input.emLuta && !g.input.aim && !g.police.level && !g.n.act && !g.n.falando && !(p.car && p.car.speed > 17); }
  // De 120 em 120 ms, em tempo real (js/avisos.js)
  passa(A, dt) {
    const g = this.g; if (g.state !== 'play') return; if (g.menuOpen) { this.q = 0; const m = g.n.m, a = m.telemovel?.h ? 'fone' : m.presentes?.h ? 'quem' : $('#map')?.hidden === false ? 'mapa' : ''; if (a !== this.a && a) this.viu(a); this.a = a; return; } this.a = '';
    /* nas primeiras missões, as setas dizem logo como se tiram */ const r = g.missions.run; if (r !== this.run) { this.run = r; if (r) this.t = min(this.t, 7000); }
    this.t -= dt; if (!this.calma(A)) { this.q = 0; return; } this.q += dt; if (this.t > 0 || this.q < 2500 || g.opt.dicas === false) return; const o = this.escolhe(); if (!o) { this.t = 15000; return; }
    this.vez++; this.t = this.ritmo(); this.q = 0; (g.stats.lemb ||= {})[o[0]] = (g.stats.lemb[o[0]] || 0) + 1; A.poe({ txt: g.tel ? o[4] : g.input.cm.rotula(o[3]), k: 'dica', i: '', p: 0, ja: true, seg: g.tel ? 5 : 6, gr: 'dica', mini: true });
  }
}
