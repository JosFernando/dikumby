// Trabalho de mãos com jeito: uma agulha vai e vem numa régua e carrega-se quando está no verde (assentar blocos, forçar uma fechadura, abrir a massa).
// A tecla é a mesma de tudo (E), e no telemóvel é o botão que já lá está.
import { el } from '../nucleo.js';
import { clamp } from '../util.js';
const CSS = `#ritmo{position:absolute;left:50%;bottom:31%;width:min(340px,46vw);height:22px;margin-left:calc(min(340px,46vw)/-2);border-radius:99px;background:rgba(20,16,12,.62);box-shadow:0 0 0 3px rgba(247,241,227,.85);transition:opacity .15s;pointer-events:none}#ritmo[hidden]{display:block;opacity:0}#ritmo i,#ritmo u{position:absolute;top:3px;bottom:3px;border-radius:99px}#ritmo i{background:#e0a92e}#ritmo u{background:#35b46f}#ritmo b{position:absolute;top:-7px;bottom:-7px;width:7px;margin-left:-3.500px;border-radius:9px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.6)}#ritmo.bom{box-shadow:0 0 0 4px #35b46f}#ritmo.mau{box-shadow:0 0 0 4px #e2562d}#ritmo span{position:absolute;left:0;right:0;top:-34px;text-align:center;font:800 18px/1.1 var(--ui);color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.8)}.toque #ritmo{bottom:34%;height:16px}.toque #ritmo span{font-size:15px;top:-26px}`;
// vezes: quantas têm de sair bem. cada(i, nota): depois de cada uma (nota 2 certo, 1 quase, 0 falhou), pode demorar. ponto: { x, z } de onde se trabalha:
// fundo: a que altura do ecrã fica a régua, em %, quando o sítio do costume tapa as mãos. quem se afasta pára a agulha e pode voltar (solto). Devolve { certos, tortos }
export async function ritmo(m, { vezes = 5, texto = 'Assentar', txt, vel = 2.1, largo = 0.2, cada, ponto, solto = false, raio = 1.5, para, fundo } = {}) {
  const g = m.g, n = m.n, p = m.p, R = el('div'), Z = el('i'), U = el('u'), A = el('b'), T = el('span'); n.estilo('ritmo', CSS); R.id = 'ritmo'; if (fundo) R.style.bottom = fundo + '%'; R.hidden = true; R.append(Z, U, A, T); document.getElementById('top').parentNode.append(R); m.noFim(() => R.remove());
  const s = g.agulha = { x: 0, alvo: 0.5, w: largo, on: false }; let ok = 0, tortos = 0, seguidos = 0, t = 0; if (txt) m.obj(txt); try {
    while (ok < vezes) {
      const w = s.w = clamp(largo * (1 + seguidos * 0.35), 0.08, 0.6); s.alvo = 0.2 + Math.random() * 0.6; Z.style.left = `${clamp(s.alvo - w, 0, 1) * 100}%`; Z.style.right = `${clamp(1 - s.alvo - w, 0, 1) * 100}%`; U.style.left = `${clamp(s.alvo - w / 2, 0, 1) * 100}%`; U.style.right = `${clamp(1 - s.alvo - w / 2, 0, 1) * 100}%`; T.textContent = `${ok} de ${vezes}`; let nota = -1;
      if (ponto && solto) m.marcaEm(ponto, 0.9); await m.espera(dt => {
        if (para?.()) { nota = -2; return true; } const perto = !ponto || Math.hypot(ponto.x - p.pos.x, ponto.z - p.pos.z) < raio, on = s.on = perto && !n.falando && !g.cut && !n.pilha.length && p.st === 'foot'; R.hidden = !on; if (!solto) p.preso = true; if (!on) return false; t += dt * vel; s.x = 0.5 - 0.5 * Math.cos(t); A.style.left = s.x * 100 + '%';
        if (n.accao('ritmo', texto, { d: -6, sempre: true })) { const d = Math.abs(s.x - s.alvo); nota = d <= w / 2 ? 2 : d <= w ? 1 : 0; return true; } return false;
      }); if (nota === -2) break; R.className = nota ? 'bom' : 'mau'; T.textContent = nota === 2 ? 'Certinho!' : nota ? 'Dá para o gasto' : 'Torto. Outra vez'; g.audio.ui?.(nota ? 1 : 0); if (nota) { ok++; seguidos = 0; } else { tortos++; seguidos++; } s.on = false; if (cada) await cada(ok, nota); await m.dorme(0.3); R.className = '';
    }
  } finally { p.preso = false; R.remove(); g.agulha = null; if (ponto && solto) m.semMarca?.(); } return { certos: ok, tortos };
}
