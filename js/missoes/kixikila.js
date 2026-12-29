// «A kixikila»: o assalto ao banco e a fuga da prisão. Já não abre o jogo: este assalto saiu do princípio (a primeira missão é «Chegar à banda»,
// js/trilhos/banda.js) e só volta refeito. Quem o tinha feito ainda encontra a fuga à espera.
import { golpe, banda } from './golpe.js';
import { fuga } from './fuga.js';
import { rua, sala } from './golpe_sala.js';
import { parlatorio, vala, veGrade } from './fuga_sitios.js';
// Quem dá estas missões espera na banda de quem joga: se a pessoa muda de banda, mudam de sítio também
const muda = (g, H) => { const b = banda(g.n).nome; if (H.bandaK === b || H.m) return; H.bandaK = b; for (const id of ['golpe', 'fuga']) { if (!H.sitios.delete(id)) continue; g.n.tira('mis:' + id); H.largaGente(id); H.disp = H.disp.filter(d => d.q.id !== id); } };
export const GOLPE = { id: 'golpe', nome: 'A kixikila', letra: 'A', cor: '#c8391f', principal: true, historia: true, quando: (g, H) => !!H.feitas.golpe, constroi: c => { rua(c); vala(c); }, salas: n => { sala(n); parlatorio(n); }, passa: (g, H) => { veGrade(g); muda(g, H); }, missoes: [golpe, fuga] };
