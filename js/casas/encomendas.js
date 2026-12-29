// Encomendar móveis e electrodomésticos: o balcão ao fundo dos hipermercados (js/mod/hiper.js) e a loja Móveis Kubico
// (js/portas/servicos.js). Escolhe-se, paga-se, e quando se chega a casa já lá está tudo montado (js/mod/casas.js, encomenda).
import { LISTA as CASA } from '../mod/casas.js';
import { POSE } from '../gente/poses.js';
const { round, random } = Math, pick = a => a[(random() * a.length) | 0];
const DIZ = { vende: ['Tudo isto se entrega em casa.', 'Boas! Vê à vontade. A entrega é por nossa conta.', 'Escolhe, que a carrinha está pronta.'], vai: ['Está feito! Quando chegares, já lá está.', 'A malta monta tudo. Só não faz a cama.', 'Boa escolha. Segue já na carrinha.'], sem: ['Boas! E isto entrega-se onde?', 'Primeiro a casa, depois os móveis.'] };

// quem: nome de quem vende; e: a pessoa; f: parte do preço normal que se paga [de costume, o que está em promoção]; salta: para a promoção não ser a mesma em toda a parte
export async function encomendas(n, { quem, e, corpo = e, f = [1, 0.8], salta = 0, titulo = 'Móveis e electrodomésticos' }) {
  const g = n.g, C = n.m.casas; if (!C || n.falando || n.pilha.length) return; const L = C.minhas.filter(id => !C.c[id].fora);
  if (!L.length) { const v = await n.conversa(quem, DIZ.sem, [{ t: 'Onde há casas livres?', v: 1 }, { t: 'Vou só vendo', v: 0 }], { corpo, livre: true }), q = C.F.rangel; if (v && q) { g.userGoal(q.x, q.z); g.hud.toast('Caminho marcado: o quarto no Rangel é o mais barato'); } return; }
  let id = L.includes(C.morada) ? C.morada : L[0]; const d = (n.m.bens?.hoje ?? n.m.perfil?.dia ?? 0) + salta, T = C.naLoja(id), hoje = T[((d % T.length) + T.length) % T.length], kz = q => round(q.preco * f[q.k === hoje.k ? 1 : 0] / 100) * 100, fala = L => g.vida.fala.diz(e, pick(L), 3, 1.95); fala(DIZ.vende);
  n.menu({ titulo, sub: () => `Entrega grátis: ${CASA[id].nome}. Hoje há ${round((1 - f[1]) * 100)} % de desconto em «${hoje.nome}».`, itens: () => [...(L.length > 1 ? [{ nome: 'Entregar noutra casa', desc: `Agora: ${CASA[id].nome}`, fica: true, faz: () => { id = L[(L.indexOf(id) + 1) % L.length]; } }] : []), ...C.naLoja(id).map(q => q.preco ? { nome: `${q.nome}: ${q.novo}`, desc: `Tens: ${q.agora}`, preco: kz(q), fica: true, faz: () => { if (!C.encomenda(id, q.k, kz(q))) return; e.gesto?.(POSE.le, 1.6); fala(DIZ.vai); g.audio.success?.(); } } : { nome: q.nome, desc: q.agora, valor: 'Já tens do melhor', ok: false })] });
}
