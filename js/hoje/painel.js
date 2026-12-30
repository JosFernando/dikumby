// O painel de «O teu dia», o álbum de cromos e o gesto de apanhar o cromo. Só se carrega quando faz falta (js/mod/hoje.js)
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { fmtKz, clamp, smooth, wrapAngle } from '../util.js';
import { icone } from '../icones.js';
import { chama } from '../mod/ofensiva.js';
import { PAGA, CHEIO, SEMANA, PAGASEM, CROMO, REPETIDO, ALBUM } from '../mod/hoje.js';
import { BAIRROS, NOMES, PLACES } from '../mapa.js';
import { mao, maoLivre } from '../gente/maos.js';
const { floor, round, max, min, sin, cos, hypot, PI } = Math, KZ = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), DIAS = 'STQQSSD', bits = n => { let k = 0; for (; n; n &= n - 1) k++; return k; };
const CSS = `
#nmenu .sheet.dj{background:#12313f;padding-top:26px;overflow:auto}.dj::before{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:repeating-linear-gradient(90deg,#c8321f 0 12px,#17110d 12px 15px,#f0b429 15px 27px,#17110d 27px 30px)}
.dj .corpo{display:flex;flex-direction:column;gap:9px}.dj .corpo>*{flex:none}.dj h3{margin:8px 0 0;font:800 17px/1.1 var(--ui);color:#ffd08a}
.dj-topo{display:flex;align-items:center;gap:10px}.dj-topo .chama{width:34px;height:34px}.dj-topo>b{font:800 30px/1 var(--ui)}.dj-topo>span{font:600 16px/1.05 var(--ui);opacity:.86;flex:1}.dj-topo button{min-height:40px;padding:0 14px;border:0;border-radius:20px;background:#ffc93c;color:#1c1410;font:800 16px/1 var(--ui);cursor:pointer}
.dj-t{position:relative;display:grid;grid-template-columns:38px 1fr auto;align-items:center;gap:0 11px;padding:10px 12px 13px;border-radius:12px;background:rgba(247,241,227,.08);overflow:hidden}.dj-t>i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(247,241,227,.14);color:#ffd08a}.dj-t>i .ic{width:20px;height:20px}.dj-t strong{display:block;font:700 18px/1.14 var(--ui)}.dj-t small{display:block;font:600 14.500px/1.15 var(--ui);opacity:.76;margin-top:2px;font-variant-numeric:tabular-nums}.dj-t em{font:800 16px/1 var(--ui);font-style:normal;color:#ffd257;text-align:right;white-space:nowrap}
.dj-t u{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(247,241,227,.16)}.dj-t u b{display:block;height:100%;background:#ff9a52;transform-origin:0 50%}.dj-t.ok>i{background:#1d8a57;color:#fff}.dj-t.ok em{color:#a6e8c2}.dj-t.ok u b{background:#33b57a}.dj-t.ok strong{opacity:.8}
.dj-c{display:grid;grid-template-columns:84px 1fr;gap:14px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(247,241,227,.08)}.dj-c>svg{width:84px;height:114px;border-radius:5px;box-shadow:0 4px 12px rgba(0,0,0,.4)}.dj-c strong{display:block;font:700 18px/1.14 var(--ui)}.dj-c p{margin:3px 0 0;font:500 15.500px/1.25 var(--ui);opacity:.9}.dj-c button,.dj-b button{margin-top:8px;min-height:38px;padding:0 15px;border:0;border-radius:19px;background:#ff9a52;color:#1c1410;font:800 15.500px/1 var(--ui);cursor:pointer}
.dj-b{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:rgba(247,241,227,.08)}.dj-b span{flex:1}.dj-b strong{display:block;font:700 18px/1.14 var(--ui)}.dj-b small{display:block;font:600 14.500px/1.2 var(--ui);opacity:.78}.dj-b button{margin:0}
.dj-s{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;list-style:none;margin:0;padding:0;text-align:center;font:700 14px/1 var(--ui)}.dj-s li{display:grid;justify-items:center;gap:5px;opacity:.8}.dj-s i{width:26px;height:26px;border-radius:50%;background:rgba(247,241,227,.13);display:grid;place-items:center}.dj-s .hoje{opacity:1;color:#ffd257}.dj-s .hoje i{box-shadow:0 0 0 2px #ffd257}.dj-s .ok i{background:#f0b429;color:#1c1410}.dj-s i .ic{width:16px;height:16px;stroke-width:3.400}.dj p.nota{margin:0;font:600 15px/1.3 var(--ui);opacity:.82}
.dj-a{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;padding:2px}.dj-a button{padding:0;border:0;background:none;min-height:0;cursor:pointer;border-radius:5px;line-height:0}.dj-a svg{width:100%;height:auto;border-radius:5px;box-shadow:0 3px 9px rgba(0,0,0,.4)}.dj-a .falta{display:grid;place-items:center;aspect-ratio:140/190;border-radius:5px;border:2px dashed rgba(247,241,227,.28);font:800 24px/1 var(--ui);color:rgba(247,241,227,.4)}
#nmenu .sheet.dj1{background:#12313f;width:min(560px,100%);text-align:center}.dj1 .corpo{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center;text-align:left}.dj1 .cr{perspective:900px}.dj1 .cr svg{display:block;height:min(266px,calc(100vh - 205px));width:auto;aspect-ratio:140/190;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.5)}.dj1 .cr.gira svg{animation:djg .8s cubic-bezier(.2,.8,.3,1) both}@keyframes djg{from{transform:rotateY(-170deg) scale(.6)}}.dj1 p{margin:0 0 10px;font:500 18px/1.35 var(--ui)}.dj1 strong{display:block;font:800 21px/1.1 var(--ui);color:#ffd257;margin-bottom:6px}
.toque .dj-t strong,.toque .dj-c strong,.toque .dj-b strong{font-size:16px}.toque .dj-t{padding:8px 10px 11px}.toque .dj1 p{font-size:16px}
@media (prefers-reduced-motion:reduce){.dj1 .cr.gira svg{animation:none}}`;
const svg = (H, i, verso) => { const t = document.createElement('div'); t.innerHTML = H.C.desenho(i, verso); return t.firstChild; };
const falta = H => { const m = max(1, round((H.O?.falta ?? 36e5) / 6e4)), h = floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }, minus = t => t[0].toLowerCase() + t.slice(1), conta = (v, T) => `${KZ(floor(v))} de ${KZ(T.q)}${T.un ? ' ' + T.un : ''}`;

// O dia: tarefas, cromo, bairro, semana e o que vem amanhã
export function dia(H) {
  const g = H.g, n = g.n; n.estilo('hoje', CSS); H.ve(); let i = 0; const h = n.painel({
    titulo: 'O teu dia', classe: 'lado dj', voltar: 'Fechar', sub: () => `Muda daqui a ${falta(H)}`, fim: () => clearInterval(i),
    constroi: c => {
      const O = H.O, topo = el('div', 'dj-topo'); if (O) { topo.append(chama(O.n), el('b', '', String(O.n)), el('span', '', O.n === 1 ? 'dia seguido' : 'dias seguidos')); if (O.roda) { const b = el('button', '', O.roda > 1 ? `Roleta · ${O.roda} voltas` : 'Rodar a roleta'); b.type = 'button'; b.onclick = () => { n.fechaPilha(); O.abre(); }; topo.append(b); } c.append(topo); }
      for (const k of [0, 1, 2]) { const T = H.tarefa(k); if (!T) continue; const ok = H.pronta(k), v = H.feito(k), e = el('div', 'dj-t' + (ok ? ' ok' : '')), I = el('i'), s = el('span'), u = el('u'), b = el('b'); I.innerHTML = icone(ok ? 'certo' : T.i || { pe: 'corre', obra: 'saco', roda: 'carro', foto: 'vista', danca: 'gesto', compra: 'saco' }[T.id] || 'alvo'); s.append(el('strong', '', T.t), el('small', '', ok ? 'Feita' : T.q > 1 ? conta(v, T) : 'Por fazer')); b.style.transform = `scaleX(${clamp(v / T.q, 0, 1).toFixed(3)})`; u.append(b); e.append(I, s, el('em', '', k ? `+${fmtKz(PAGA[k])}` : '+1 volta'), u); c.append(e); }
      c.append(el('p', 'nota', H.h & 1 ? `Dia em cheio! Recebeste mais ${fmtKz(CHEIO)}.` : `As três feitas dão mais ${fmtKz(CHEIO)}.`));
      const i0 = H.numero(), q = H.C.CROMOS[i0], d = el('div', 'dj-c'), x = el('span'); d.append(svg(H, i0, !H.c)); if (H.c) x.append(el('strong', '', q.t), el('p', '', q.d)); else { x.append(el('strong', '', 'Cromo do dia'), el('p', '', `Está ${q.onde}. Ao pé, brilha e ouve-se.`)); const b = el('button', '', 'Marcar no mapa'); b.type = 'button'; b.onclick = () => { const K = H.K, p = PLACES[q.sitio]; n.fechaPilha(); g.userGoal(K?.mx ?? p.x, K?.mz ?? p.z); g.hud.toast('Cromo do dia: zona marcada no mapa', 'bom'); }; x.append(b); } d.append(x); c.append(d);
      const z = H.bairro, B = el('div', 'dj-b'), bs = el('span'), bb = el('button', '', 'Marcar'); bb.type = 'button'; bs.append(el('strong', '', `Bairro do dia: ${BAIRROS[z][0]}`), el('small', '', 'Missões, biscates e serviços rendem lá mais metade')); bb.onclick = () => { const p = sitioDe(z); n.fechaPilha(); if (p) { g.userGoal(p[0], p[1]); g.hud.toast(`${BAIRROS[z][0]}: marcado no mapa`, 'bom'); } }; B.append(bs, bb); c.append(B);
      const w = el('ol', 'dj-s'), hj = (H.d + 3) % 7; [...DIAS].forEach((L, k) => { const ok = k <= hj && floor(H.h / 2 ** (hj - k)) % 2, li = el('li', (ok ? 'ok' : '') + (k === hj ? ' hoje' : '')), I = el('i'); if (ok) I.innerHTML = icone('certo'); li.append(L, I); w.append(li); }); c.append(el('h3', '', `Semana em cheio: ${min(H.cheios, SEMANA)} de ${SEMANA} dias`), w, el('p', 'nota', H.w === H.semana ? 'A prenda desta semana já é tua.' : `Cinco dias em cheio dão ${fmtKz(PAGASEM)}.`));
      const a = H.C.CROMOS[H.numero(H.d + 1)]; c.append(el('h3', '', 'Amanhã'), el('p', 'nota', `${H.tarefa(1, H.d + 1).t}; ${minus(H.tarefa(2, H.d + 1).t)}; e um cromo ${a.onde}.`));
    },
  }); const b = el('button', '', `Álbum · ${bits(H.al)} de 30`); b.type = 'button'; b.onclick = () => album(H); h.nav.prepend(b); i = setInterval(() => h.refaz(), 5000); return h;
}
// O sítio de um bairro para onde mandar as setas: o lugar com o mesmo nome ou o nome grande do mapa
const sitioDe = id => { const p = PLACES[id]; return p ? [p.x, p.z] : LETRAS.get(id) || null; };
const LETRAS = new Map(NOMES.map(q => [q[0], [q[1], q[2]]]));

export function album(H) {
  const n = H.g.n; n.estilo('hoje', CSS); return n.painel({ titulo: 'Luanda em cromos', classe: 'largo dj', sub: () => { const k = bits(H.al); return k > 29 ? 'Álbum completo. Luanda inteira!' : `${k} de 30. O álbum cheio dá ${fmtKz(ALBUM)}`; }, constroi: c => { const G = el('div', 'dj-a'); H.C.CROMOS.forEach((q, i) => { if (!(H.al & 2 ** i)) { G.append(el('span', 'falta', String(i + 1))); return; } const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', q.t); b.append(svg(H, i)); b.onclick = () => cromo(H, { i, ver: true }); G.append(b); }); c.append(G); } });
}
// Um cromo em grande, com o que ele conta
export function cromo(H, { i, novo, todos, ver }) {
  const n = H.g.n, q = H.C.CROMOS[i]; n.estilo('hoje', CSS); const h = n.painel({ titulo: ver ? q.t : novo ? 'Cromo novo!' : 'Cromo repetido', classe: 'dj1', voltar: ver ? 'Voltar' : 'Fechar', sub: ver ? '' : `${bits(H.al)} de 30 no álbum`, constroi: c => { const e = el('div', 'cr' + (ver ? '' : ' gira')), t = el('div'); e.append(svg(H, i)); if (!ver) t.append(el('strong', '', `+${fmtKz((novo ? CROMO : REPETIDO) + (todos ? ALBUM : 0))}`)); t.append(el('p', '', q.d)); if (todos) t.append(el('p', '', 'Álbum completo: Luanda inteira na tua mão!')); else if (!ver) t.append(el('p', '', novo ? 'Amanhã há outro, noutro bairro.' : 'Já o tinhas: ficas com o valor.')); c.append(e, t); } });
  if (!ver) { const b = el('button', '', 'Ver o álbum'); b.type = 'button'; b.onclick = () => album(H); h.nav.prepend(b); } return h;
}

// ---------- Apanhar o cromo ----------
// A mão direita vai buscá-lo ao ar, trá-lo para diante dos olhos e a pessoa fica a vê-lo. fim(ok)
const A = new THREE.Vector3(), Pp = new THREE.Vector3(), Dd = new THREE.Vector3(), M = new THREE.Vector3();
export function apanha(H, K, fim) {
  const g = H.g, J = g.player; if (J.aposPose || J.guia || J.car || J.st !== 'foot') return false; const yaw = Math.atan2(K.x - J.pos.x, K.z - J.pos.z), c0 = K.c.position.clone(), r0 = K.c.rotation.y, S = { t: 0, w: 0, fora: 0 }; K.l.visible = false;
  const passo = (b, dt) => {
    S.t += dt; if (S.t < 0.5 && !S.fora) J.yaw += wrapAngle(yaw - J.yaw) * min(1, dt * 11); if (J.speed > 1.6 || J.car || J.st !== 'foot' || b.rag || g.dying) S.fora = 1; const F = J.yaw, fx = sin(F), fz = cos(F), k = smooth(0.42, 0.95, S.t); S.w = S.fora ? max(0, S.w - dt * 5) : smooth(0, 0.36, S.t) * (1 - smooth(2.15, 2.5, S.t));
    /* onde está o cromo: no ar e, a seguir, ao lado do ombro direito, onde a câmara também o vê */ M.set(J.pos.x + fx * 0.42 - fz * 0.27, J.pos.y + 1.4, J.pos.z + fz * 0.42 + fx * 0.27); K.c.position.set(c0.x + (M.x - K.m.position.x - c0.x) * k, c0.y + (M.y - K.m.position.y - c0.y) * k, c0.z + (M.z - K.m.position.z - c0.z) * k); K.c.scale.setScalar(1 - 0.58 * k); K.c.rotation.y = r0 + (F + PI - r0) * min(1, k * 1.2); K.c.rotation.x = -0.35 * k;
    A.copy(K.m.position).add(K.c.position); A.y -= 0.24 * K.c.scale.y; Pp.set(-fz * 0.5 + -fx * 0.2, 0.55, fx * 0.5 - fz * 0.2).normalize(); Dd.set(fx * 0.35, 0.9, fz * 0.35).normalize(); mao(b, 'D', A, S.w, Pp, Dd, 0.35); if (S.t > 0.5) b.fecha?.(2);
    if (S.t > 2.5 || S.fora && S.w < 0.03) { maoLivre(b, 'D'); if (J.aposPose === passo) J.aposPose = null; if (S.fora && S.t < 0.9) { K.c.position.copy(c0); K.c.scale.setScalar(1); K.c.rotation.x = 0; K.l.visible = true; fim(false); } else fim(true); }
  }; J.aposPose = passo; g.audio.ruido?.('o_papel', 0.5); return true;
}
