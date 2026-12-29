// «Formar família», os capítulos com três caminhos. As missões são dados (a forma está em js/mod/trilhos.js); para juntar outra basta escrevê-la e
// pô-la nesta lista.
import { comCaminhos } from '../mod/trilhos.js';
import { banda } from './banda.js';
import { kumbu } from './kumbu.js';
import { alguem } from './alguem.js';
// Quem as dá está ao pé da banda de quem joga: se a pessoa muda de banda, mudam de sítio também
const muda = (g, H) => { const q = g.n.m.quintal?.meu, k = (q?.nome || '') + '|' + (g.n.m.perfil?.partida?.()?.nome || ''); if (H.vidaK === k || H.m) return; H.vidaK = k; for (const { id } of VIDA.missoes) { if (!H.sitios.delete(id)) continue; g.n.tira('mis:' + id); H.largaGente(id); H.disp = H.disp.filter(d => d.q.id !== id); } };
// É com isto que o jogo começa. Quem ficou entre o assalto e a fuga (jogos antigos) acaba primeiro a fuga, ou deixa-a para depois
export const VIDA = { id: 'vida', nome: 'Formar família', letra: 'F', cor: '#b3203f', principal: true, historia: true, quando: (g, H) => !H.feitas.golpe || !!(H.feitas.fuga || H.esc.salto), passa: muda, passada: (g, q) => !!g.n.m.historia?.passou(q.id), missoes: [banda, kumbu, alguem].map(comCaminhos) };
