// A escolha dos gráficos. Da primeira vez pergunta-se antes de erguer a cidade, com a recomendada para o aparelho já marcada, e ao fim de alguns
// segundos segue-se com ela. Depois muda-se no menu, no nome da qualidade
import { el } from './nucleo.js';
import { TEL } from './versao.js';
export const NOMES = { poupa: 'Muito leves', movel: 'Leves', baixa: 'Normais', media: 'Bons', alta: 'Altos', ultra: 'Máximos' };
const GRAUS = Object.keys(NOMES), PODE = TEL ? GRAUS.slice(0, 4) : GRAUS, ESPERA = 12;
const DIZ = { poupa: 'Poupam bateria. Menos gente e menos árvores.', movel: 'O jogo anda solto e gasta pouca bateria.', baixa: 'Imagem mais nítida, mais gente e mais carros na rua.', media: 'Mais nitidez e mais pormenor ao longe.', alta: 'Muita nitidez, ruas cheias e sombras finas.', ultra: 'Tudo no máximo.' };
// As três que se mostram: a recomendada e as vizinhas
export const tres = rec => { const i = Math.max(0, PODE.indexOf(rec)), a = Math.max(0, Math.min(i - 1, PODE.length - 3)); return PODE.slice(a, a + 3); };

// Devolve o grau escolhido, ou null se fechou sem mexer. conta: segue sozinho com a recomendada
export function escolhe({ rec, agora = rec, conta = false }) {
  return new Promise(fim => {
    const S = el('section'), C = el('div', 'graf-cx'), B = [], T0 = performance.now(); let t = 0; S.id = 's-graf'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-labelledby', 'graf-t');
    const sai = q => { clearInterval(t); removeEventListener('keydown', tecla, true); S.remove(); fim(q); }, h = el('h2', '', 'Que gráficos preferes?'); h.id = 'graf-t';
    const topo = el('div', 'graf-topo'); topo.append(h); if (!conta) { const x = el('button', 'graf-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.onclick = () => sai(null); topo.append(x); }
    const L = el('div', 'graf-l'); for (const q of tres(rec)) {
      const b = el('button', 'graf-b' + (q === rec ? ' rec' : '')), i = GRAUS.indexOf(q), n = el('span', 'graf-n'); b.type = 'button'; const barras = el('i', 'graf-i'); barras.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 5; k++) barras.append(el('u', k < Math.max(1, i) ? 'sim' : '')); n.append(barras, el('b', '', NOMES[q]));
      b.append(n, el('em', '', q === rec ? 'Recomendados' : GRAUS.indexOf(q) > GRAUS.indexOf(rec) ? 'Pode andar mais devagar' : 'Ainda mais solto'), el('span', 'graf-d', DIZ[q])); if (!conta && q === agora) b.setAttribute('aria-current', 'true'); b.onclick = () => sai(q); L.append(b); B.push(b);
    }
    const pe = el('p', 'graf-p', conta ? '' : 'Mudar de gráficos volta a abrir o jogo. O que tens fica guardado.'); C.append(topo, L, pe); S.append(C); document.body.append(S);
    const tecla = e => { const k = B.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); B[(k + d + B.length) % B.length].focus(); } else if (/^[1-3]$/.test(e.key)) sai(tres(rec)[e.key - 1]); else if (e.key === 'Escape' && !conta) { e.stopPropagation(); sai(null); } }; addEventListener('keydown', tecla, true);
    B[tres(rec).indexOf(rec)]?.focus({ preventScroll: true }); if (!conta) return;
    const conta_ = () => { const s = Math.ceil(ESPERA - (performance.now() - T0) / 1000); if (s <= 0) { sai(rec); return; } pe.textContent = `Sem resposta, abre com os recomendados em ${s} s. Podes mudar depois, no menu.`; }; conta_(); t = setInterval(conta_, 250);
  });
}
