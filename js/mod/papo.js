// Conversa entre jogadores: escrever (Enter), gestos que os outros vêem, e o que se faz com quem está ao pé (E).
// Passa tudo pela caixa da rede, em pedaços pequenos, e valida-se à chegada. O texto dos outros entra sempre como texto
// simples, nunca é lido em voz alta e nunca se grava. Quem recebe pode silenciar.
// Na cidade aberta anda gente que não se conhece: frases e gestos são para todos, mas texto escrito só passa entre quem os
// dois lados aceitaram como amigo. Quem recebe é que confirma, por isso um jogo mexido não consegue escrever a estranhos.
//   diz(txt, para?)  kumbu(amigo, v)  destino(amigo?)  gesto(id)  maisPerto(r)  GESTOS
import { el } from '../nucleo.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { clamp, damp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';
const $ = s => document.querySelector(s), TODOS = 0, UM = 1, KUMBU = 2, DESTINO = 3, GESTO = 4, PEDE = 5, MAXK = 10000, MAXT = 120;
export const ACEITA = 6, CONVITE = 7; // CONVITE: quem abriu um link prova a quem o mandou que o tem (js/mod/entrada.js)
export const GESTOS = [['acena', 'Acenar', POSE.acena, 2.6], ['aplaude', 'Aplaudir', POSE.aplaude, 3], ['festeja', 'Festejar', POSE.festeja, 3], ['canta', 'Cantar', POSE.canta, 5], ['reclama', 'Reclamar', POSE.discute, 3], ['aponta', 'Apontar', POSE.aponta, 2.2]];
// Pela ordem que o servidor conhece (online/api/rede.js)
const QUEIXAS = ['Insulta quem joga', 'Assedia', 'Estraga o jogo aos outros', 'Tem um nome impróprio', 'Outra coisa'], QUEIXA = ['insultos', 'assédio', 'estraga o jogo', 'nome impróprio', 'outra coisa'];
const limpo = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, MAXT) : '';
const CSS = `
#papo{position:absolute;left:252px;bottom:158px;width:min(360px,30vw);display:grid;gap:3px;justify-items:start;pointer-events:none;font:600 17px/1.2 var(--ui)}
#papo p{margin:0;padding:4px 11px 5px;border-radius:12px 12px 12px 4px;background:rgba(14,20,24,.72);overflow-wrap:anywhere;transition:opacity .6s}#papo p.sai{opacity:0}#papo b{margin-right:6px}#papo i{font-style:normal;opacity:.7;margin-right:6px}
#papo-e{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:8;display:flex;gap:6px;width:min(620px,92vw);padding:8px;border-radius:14px;background:rgba(14,28,38,.95);box-shadow:0 10px 30px rgba(0,0,0,.45)}
#papo-e input{flex:1;min-height:44px;border:0;border-radius:8px;padding:6px 14px;background:#0a3040;font-weight:600;-webkit-user-select:text;user-select:text}#papo-e button{min-height:44px;padding:4px 16px;border-radius:8px;font-size:18px}
#frases .gestos{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;grid-column:1/-1}#frases .gestos button{padding:4px 8px;font-size:16px;text-align:center}#frases button:not([data-n])::before{display:none}
.toque #papo-e{bottom:auto;top:calc(8px + var(--topo,0px))}`;

export default class Papo {
  constructor(g) {
    const n = g.n; this.g = g; this.fila = []; this.c = (Math.random() * 900) | 0; this.tE = 0; this.tL = 0; this.mudos = new Set(); this.pedi = new Map(); this.pedem = new Map(); this.on = false; this.para = null; this.w = 0; this.alvo = null; this.ta = 0; n.estilo('papo', CSS); n.recebeDe('pa', (a, c, tipo, x, para) => this.chega(a, tipo, x, para), true);
    this.log = el('div'); this.log.id = 'papo'; this.log.setAttribute('role', 'log'); $('#hud').append(this.log); const F = this.F = el('form'), i = this.i = el('input'), x = el('button', '', 'Fechar'); F.id = 'papo-e'; F.hidden = true; i.type = 'text'; i.maxLength = MAXT; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Mensagem'); x.type = 'button'; F.append(i, el('button', 'go', 'Enviar'), x); document.body.append(F);
    F.onsubmit = e => { e.preventDefault(); const t = limpo(i.value); if (t) this.diz(t, this.para?.id); this.fecha(); }; x.onclick = () => this.fecha(); i.addEventListener('keydown', e => { if (e.code === 'Escape') { e.preventDefault(); this.fecha(); } });
    if (TEL) $('.cima')?.prepend($('#falar')); n.dica({ id: 'papo', grupo: 'Amigos', titulo: 'Falar com a malta', txt: '<b>Enter</b> escreve a todos. Ao pé de alguém, <b>E</b> cumprimenta, manda kumbu ou desafia.', toque: '<b>Falar</b> escreve ou faz um gesto. Ao pé de alguém aparece o botão com o nome.', quando: () => g.rede.on && !g.rede.ponte?.aberta && g.rede.amigos.size > 0 });
    n.dica({ id: 'rua', grupo: 'Amigos', titulo: 'Gente a jogar', txt: 'Quem tem nome por cima da cabeça anda a jogar na cidade; alguns são comandados pelo jogo. <b>V</b> dá frases e gestos.', toque: 'Quem tem nome anda a jogar na cidade; alguns são comandados pelo jogo. <b>Falar</b> dá frases e gestos.', quando: () => g.rede.on && !!g.rede.ponte?.aberta && !!this.maisPerto(30) });
  }
  // ---------- Enviar ----------
  manda(tipo, x, para) { if (!this.g.rede.on) return false; if (this.fila.length > 5) { this.g.hud.toast('Devagar! Escreves depressa demais', 'alerta'); return false; } this.c = (this.c + 1) % 1000; this.fila.push(para ? [this.c, tipo, x, para] : [this.c, tipo, x]); return true; }
  diz(txt, para) {
    const g = this.g, t = limpo(txt), p = g.player, a = para && g.rede.amigos.get(para); if (!t || (para && !a)) return false; if (!this.podeEscrever(a)) return false; if (!this.manda(para ? UM : TODOS, t, para)) return false; if (!para) g.vida.fala.diz(p.car || p, t, clamp(2.5 + t.length * 0.05, 3, 7), p.car ? 2.2 : 2.05, 'jog');
    this.escreve('Tu', '#f7f1e3', t, a && 'para ' + a.nome); g.n.m.telemovel?.amigo?.(para ? a : null, t, 1); return true;
  }
  // Na cidade aberta escreve-se só a amigos
  podeEscrever(a) { const R = this.g.rede; if (this.g.comum?.regra('texto') === 0) { this.g.hud.toast('Por agora só se fala com frases e gestos', 'alerta'); return false; } if (R.mudoAte > Date.now()) { R.calado(R.mudoAte); return false; } if (a ? R.laco(a) : R.malta().some(a => R.laco(a)) || !R.ponte?.aberta) return true; this.g.hud.toast(a ? `Para escrever a ${a.nome}, faz amizade primeiro` : 'Aqui escreve-se só a amigos. Usa frases e gestos', 'alerta'); return false; }
  // Amizade: um pede, o outro aceita, e cada lado guarda a sua metade
  pede(a) { const T = this.g.time; if (!a || this.g.rede.laco(a) || T < (this.pedi.get(a.id) || 0)) return false; if (this.pedem.has(a.id)) { this.aceita(a); return true; } this.pedi.set(a.id, T + (a.bot ? 90 : 30)); if (a.bot) this.g.n.m.bots.pedido(a); else this.manda(PEDE, 0, a.id); this.g.hud.toast(`Pedido mandado a ${a.nome}`, 'bom'); return true; }
  aceita(a) { this.pedem.delete(a.id); this.g.rede.lacos.add(a.id); this.manda(ACEITA, 0, a.id); this.g.rede.conta(); this.g.audio.success?.(); this.g.hud.toast(`${a.nome} é da tua malta`, 'bom'); }
  kumbu(a, v, pago) { const g = this.g; v = Math.round(v); if (a?.bot) { g.hud.toast(`${a.nome} não aceita kumbu`); return false; } if (!a || !(v > 0) || v > MAXK || (!pago && !g.n.paga(v, 'Para ' + a.nome, true))) return false; this.manda(KUMBU, v, a.id); this.gesto('acena'); return true; }
  destino(a) { const g = this.g, d = g.goalUser; if (!d) { g.hud.toast('Marca primeiro um destino no mapa'); return false; } this.manda(DESTINO, [Math.round(d[0]), Math.round(d[1])], a?.id); g.hud.toast(a ? `Destino mandado a ${a.nome}` : 'Destino mandado à malta', 'bom'); return true; }
  gesto(id) { const i = GESTOS.findIndex(q => q[0] === id), J = this.g.player; if (i < 0 || J.car || J.st !== 'foot' || J.swim || J.aposPose && J.aposPose !== this.pose) return false; this.meu = { k: GESTOS[i][2], fim: this.g.time + GESTOS[i][3] }; J.aposPose = this.pose ||= (b, dt) => this.meuCorpo(b, dt); if (this.g.rede.on) { this.manda(GESTO, i); this.g.n.m.bots?.gesto(i); } return true; }
  meuCorpo(b, dt) { const J = this.g.player, M = this.meu, vivo = M && this.g.time < M.fim && J.speed < 0.8 && !b.rag; this.w = damp(this.w, vivo ? 1 : 0, 9, dt); if (!vivo && this.w < 0.03) { this.w = 0; this.meu = null; if (J.aposPose === this.pose) J.aposPose = null; return; } if (M) noCorpo(b, M.k, this.w, this.g.time, 0.3); }
  // O gesto de um amigo: a rede chama depois de lhe pôr a pose
  corpo(a, B, dt) { const G = a.gesto, vivo = this.g.time < G.fim && a.sp < 0.8; G.w = damp(G.w, vivo ? 1 : 0, 9, dt); if (!vivo && G.w < 0.03) { a.gesto = null; return; } noCorpo(B, G.k, G.w, this.g.time, 0.6); }
  // ---------- Receber ----------
  chega(a, tipo, x, para) {
    const g = this.g, T = g.time, F = g.n.m.telemovel; if ((para && para !== g.rede.eu) || this.mudos.has(a.id)) return; const H = a.papoT ||= []; while (H.length && T - H[0] > 5) H.shift(); if (H.length >= 6) return; H.push(T); const laco = g.rede.laco(a);
    if (tipo === CONVITE || (tipo === ACEITA && typeof x === 'string')) { g.n.m.entrada?.[tipo === CONVITE ? 'provou' : 'confirmou'](a, x); return; }
    if (tipo === PEDE) { if (para && !laco && T > (a.pediuT || 0)) { a.pediuT = T + 45; this.pedem.set(a.id, { a, fim: T + 30 }); g.audio.tone?.(620, 880, 0.12, 0.12, 'sine'); } return; } if (tipo === ACEITA) { if (para && !laco && this.pedi.has(a.id)) { this.pedi.delete(a.id); g.rede.lacos.add(a.id); g.rede.conta(); g.audio.success?.(); g.hud.toast(`${a.nome} aceitou. Já podem escrever-se`, 'bom'); } return; }
    if (!laco && (tipo === TODOS || tipo === UM || tipo === DESTINO)) return;
    if (tipo === TODOS || tipo === UM) { const t = limpo(x); if (!t || (tipo === UM && !para)) return; g.vida.fala.diz(a.v || a, t, clamp(2.8 + t.length * 0.05, 3.2, 8), a.v ? 2.2 : 2.3, 'jog'); this.escreve(a.nome, a.cor, t, tipo === UM && 'só para ti'); g.audio.tone?.(700, 880, 0.08, 0.1, 'sine'); F?.amigo?.(tipo === UM ? a : null, t, 0, a); }
    else if (tipo === KUMBU) { const v = Math.round(Number(x)); if (!para || !(v > 0) || v > MAXK) return; g.n.recebe(v, `${a.nome} mandou-te kumbu`); F?.amigo?.(a, `${a.nome} mandou-te ${fmtKz(v)}`, 2); }
    else if (tipo === DESTINO) { if (!Array.isArray(x) || !Number.isFinite(x[0]) || !Number.isFinite(x[1])) return; const s = [clamp(x[0], -950, 1590), clamp(x[1], -1030, 1510)], nome = g.rede.lugar(...s); this.dest = { s, nome, de: a.nome, fim: T + 14 }; g.hud.toast(`${a.nome} quer ir a ${nome}`, 'bom'); }
    else if (tipo === GESTO) { const q = GESTOS[x | 0]; if (q) a.gesto = { k: q[2], fim: T + q[3], w: a.gesto?.w || 0 }; }
  }
  escreve(nome, cor, t, nota) { const p = el('p'), b = el('b', '', nome); b.style.color = cor; p.append(b); if (nota) p.append(el('i', '', `(${nota})`)); p.append(t); this.log.append(p); while (this.log.children.length > (this.g.input.touch.on ? 3 : 6)) this.log.firstChild.remove(); setTimeout(() => p.classList.add('sai'), 13000); setTimeout(() => p.remove(), 13700); }
  // ---------- Caixa de escrever ----------
  abre(para) { const g = this.g; if (this.on || !g.rede.on || !g.n.livre({ carro: true }) || !this.podeEscrever(para)) return false; this.on = true; this.para = para || null; g.rede.frases(false); g.menuOpen = true; g.input.unlock(); this.i.value = ''; this.i.placeholder = para ? `Para ${para.nome}` : 'Escreve à malta'; this.F.hidden = false; this.i.focus(); return true; }
  fecha() { if (!this.on) return; const g = this.g; this.on = false; this.para = null; this.F.hidden = true; this.i.blur(); if (g.state === 'play' && !g.n.pilha.length) g.resume(); }
  // ---------- Quem está ao pé ----------
  maisPerto(r = 2.4) { const P = this.g.player.pos; let b = null; for (const a of this.g.rede.malta()) { if (a.v || !a.b || a.b.rag || !a.e || Math.abs(a.pos.y - P.y) > 1.6) continue; const d = Math.hypot(a.pos.x - P.x, a.pos.z - P.z); if (d < r) { r = d; b = a; } } return b && { a: b, d: r }; }
  // Bloquear e denunciar: serve para estranhos, para amigos e para quem saiu há pouco. Quem denuncia também bloqueia
  denuncia(a, i) { const g = this.g, R = g.rede; if (a.bot) { this.mudos.add(a.id); R.bloqueia(a, true); g.hud.toast('Bloqueio feito. Já não se vêem nem se falam', 'bom'); return; } if (!R.ponte?.denuncia?.(a.id, i, a.laco ?? R.laco(a))) { g.hud.toast('Sem ligação. Tenta outra vez daqui a pouco', 'alerta'); return; } this.mudos.add(a.id); R.bloqueia(a, true); g.hud.toast('Denúncia enviada. Já não se vêem nem se falam', 'bom'); }
  portaFora(a) {
    const g = this.g, n = g.n, R = g.rede, vai = f => () => { n.fechaTudo(); g.resume(); f(); }, nuvem = !!R.ponte?.nuvem;
    n.menu({ titulo: `Bloquear ${a.nome}`, sub: nuvem ? 'Quem gere o jogo lê as denúncias. A pessoa não fica a saber.' : 'A pessoa não fica a saber.', vivo: true, classe: 'lado', itens: [{ nome: 'Só bloquear', desc: 'Deixam de se ver e de se falar', faz: vai(() => R.bloqueia(a)) }, ...(nuvem ? QUEIXAS.map((t, i) => ({ nome: 'Denunciar: ' + QUEIXA[i], desc: i ? '' : 'Denunciar também bloqueia', faz: vai(() => this.denuncia(a, i)) })) : [])] });
  }
  bloqueados() { const g = this.g, n = g.n, R = g.rede; n.menu({ titulo: 'Pessoas bloqueadas', sub: 'Toca num nome para deixar de bloquear.', vivo: true, classe: 'lado', itens: () => R.blq.map(b => ({ nome: b.n, desc: 'Deixar de bloquear', fica: true, faz: () => R.desbloqueia(b) })), vazio: 'Ninguém está bloqueado.' }); }
  silencia(a) { const m = this.mudos.has(a.id); m ? this.mudos.delete(a.id) : this.mudos.add(a.id); this.g.hud.toast(m ? `Voltas a ouvir ${a.nome}` : `Deixas de ouvir ${a.nome}`); }
  menu(a, longe) {
    const g = this.g, n = g.n, R = g.rede, fora = f => () => { n.fechaTudo(); g.resume(); f(); }, laco = R.laco(a), pediu = this.pedem.has(a.id), onde = () => { const d = Math.hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z); return `${R.lugar(a.pos.x, a.pos.z)}, a ${d < 950 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'}`; };
    n.menu({ titulo: a.nome, sub: () => { const q = a.e?.m; return [q?.niv ? `Nível ${q.niv}` : '', q?.kz >= 0 ? fmtKz(q.kz) : '', longe ? onde() : 'ao pé de ti'].filter(Boolean).join(' · '); }, vivo: true, classe: 'lado', itens: () => !R.amigos.has(a.id) ? [] : [
      ...(laco ? [] : [{ nome: pediu ? 'Aceitar a amizade' : 'Fazer amizade', desc: pediu ? 'Pediu-te há pouco' : 'Se aceitar, podem escrever-se e ir ter', ok: pediu || g.time > (this.pedi.get(a.id) || 0), faz: fora(() => this.pede(a)) }]),
      ...(n.m.desafio ? [{ nome: 'Desafiar', desc: 'Corridas, luta, piões, dança ou saltos', ok: n.m.desafio.pode(a), fica: true, faz: () => n.m.desafio.escolhe(a) }] : []),
      ...(longe ? [laco ? { nome: 'Ir ter', desc: 'Ficas ao lado dessa pessoa', faz: fora(() => R.junta(a)) } : { nome: 'Marcar no mapa', desc: 'O caminho até onde está agora', faz: fora(() => g.userGoal(a.pos.x, a.pos.z)) }] : []),
      ...(longe ? [] : [{ nome: 'Cumprimentar', faz: fora(() => { g.player.yaw = Math.atan2(a.pos.x - g.player.pos.x, a.pos.z - g.player.pos.z); this.gesto('acena'); if (laco) this.diz(`Tudo fixe, ${a.nome}?`); else R.diz(0); }) }]), { nome: 'Escrever', ok: laco, desc: 'Só para esta pessoa', faz: fora(() => this.abre(a)) },
      { nome: 'Dar kumbu', desc: `Até ${fmtKz(MAXK)} de cada vez`, fica: true, faz: () => { n.menu({ titulo: 'Dar kumbu', sub: `A ${a.nome}`, vivo: true, classe: 'lado', itens: [200, 500, 2000, 5000, MAXK].map(v => ({ nome: fmtKz(v), ok: n.tem(v), faz: fora(() => this.kumbu(a, v)) })) }); } },
      ...(longe ? [] : [{ nome: 'Dançar', desc: 'Kuduro, os dois lado a lado', faz: fora(() => R.dancar()) }]), { nome: 'Mandar o meu destino', ok: laco && !!g.goalUser, faz: fora(() => this.destino(a)) }, { nome: this.mudos.has(a.id) ? 'Voltar a ouvir' : 'Silenciar', desc: this.mudos.has(a.id) ? '' : 'Deixas de ver o que escreve e os gestos', fica: true, faz: () => this.silencia(a) },
      { nome: R.ponte?.nuvem ? 'Bloquear ou denunciar' : 'Bloquear', desc: laco ? 'Se um amigo se portar mal' : 'Se esta pessoa se portar mal', fica: true, faz: () => this.portaFora(a) },
    ], vazio: 'Já saiu da cidade.' });
  }
  // Respostas rápidas da conversa com um amigo, no telemóvel
  rapidas(id) { const g = this.g, a = g.rede.amigos.get(id), F = g.n.m.telemovel, q = a || g.rede.sairam().find(o => o.id === id), sai = { t: 'Bloquear ou denunciar', mudo: 1, faz: () => { F.fecha(); this.portaFora(q); } }; if (!a) return q ? [sai] : []; return [{ t: 'Mandar', diz: 'Mandei-te 500 Kz', preco: 500, faz: () => { this.kumbu(a, 500, 1); } }, { t: 'Mandar', diz: 'Mandei-te 2 000 Kz', preco: 2000, faz: () => { this.kumbu(a, 2000, 1); } }, { t: `Ir ter com ${a.nome}`, mudo: 1, faz: () => { F.fecha(); g.rede.junta(a); } }, { t: 'Mandar o meu destino', mudo: 1, ok: !!g.goalUser, faz: () => { this.destino(a); } }, { t: this.mudos.has(id) ? 'Voltar a ouvir' : 'Silenciar', mudo: 1, faz: () => { this.silencia(a); } }, sai]; }
  // O painel das frases ganha o botão de escrever e os gestos
  painel() { const E = $('#frases'); if (this.pf || !E.children.length) return; this.pf = 1; const b = el('button', '', 'Escrever'); b.type = 'button'; b.dataset.n = '↵'; b.onclick = () => this.abre(); E.prepend(b); const G = el('div', 'gestos'); for (const [id, nome] of GESTOS) { const k = el('button', '', nome); k.type = 'button'; k.onclick = () => { this.g.rede.frases(false); this.gesto(id); }; G.append(k); } const s = el('button', '', 'Sentar'); s.type = 'button'; s.onclick = () => { this.g.rede.frases(false); if (!this.g.n.m.sentar.aqui()) this.g.hud.toast('Aqui não dá para te sentares', 'alerta'); }; const d = el('button', '', 'Deitar'); d.type = 'button'; d.onclick = () => { this.g.rede.frases(false); const S = this.g.n.m.sentar; if (!S.deitar()) this.g.hud.toast(S.nega, 'alerta'); }; G.append(s, d); E.append(G); }
  update(dt) {
    const g = this.g, n = g.n, R = g.rede, I = g.input, T = g.time; this.painel(); if (!R.on) return; if (this.fila.length && T > this.tE) { n.evento('pa', ...this.fila.shift()); this.tE = T + 0.7; this.tL = T + 4; } else if (this.tL && T > this.tL && !this.fila.length) { this.tL = 0; n.poe('pa', null); }
    for (const [i, p] of this.pedem) { if (T > p.fim || !R.amigos.has(i) || R.lacos.has(i)) this.pedem.delete(i); else { if (n.accao('laco', `Aceitar a amizade de ${p.a.nome}`, { d: 0.3, tecla: 'G' })) this.aceita(p.a); break; } }
    if (this.on) { if (g.dying || g.cut) this.fecha(); return; } if (I.hit.Enter && n.livre({ carro: true })) { I.hit.Enter = 0; this.abre(); return; } const D = this.dest; if (D) { if (T > D.fim) this.dest = null; else if (n.accao('destino', `Ir a ${D.nome} com ${D.de}`, { d: 0.4, tecla: 'G' })) { this.dest = null; g.userGoal(...D.s); g.hud.toast(`${D.nome}: marcado no mapa`, 'bom'); } }
    if ((this.ta -= dt) < 0) { this.ta = 0.15; this.alvo = n.livre({ sala: false }) ? this.maisPerto() : null; } const A = this.alvo; if (A && R.amigos.has(A.a.id) && n.accao('amigo', `${A.a.nome}`, { d: A.d + 0.5 })) this.menu(A.a);
  }
}
