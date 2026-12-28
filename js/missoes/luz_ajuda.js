// Ajudas dos guiões da história «Luz no bairro»: pontos à frente de uma porta, bermas, algemas, mudar de sala, planos fixos,
// passeios com caminho certo, conversas por qualquer ordem e ficar sem telemóvel.
import * as THREE from 'three';
import { ALTO } from '../interior.js';
const { sin, cos, hypot, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Ponto a u metros para a esquerda e d metros para a frente de um lugar com yaw (uma porta, um portão)
export const em = (p, u, d) => ({ x: p.x + sin(p.yaw) * d + cos(p.yaw) * u, z: p.z + cos(p.yaw) * d - sin(p.yaw) * u, y: p.y, yaw: p.yaw });
export const vira = (a, b) => atan2((b.pos || b).x - (a.pos || a).x, (b.pos || b).z - (a.pos || a).z);
// Berma do lado de p, na rua mais perto, virada como manda o trânsito
export function beira(m, p, enc = 1.3) { const q = m.g.traffic.roads.nearestEdge(p.x, p.z), dx = p.x - q.x, dz = p.z - q.z, l = hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, k = q.e.hw - enc, x = q.x + nx * k, z = q.z + nz * k; return { x, z, y: m.chao(x, z), yaw: atan2(nz, -nx), nx, nz, passeio: { x: q.x + nx * (q.e.hw + 1.7), z: q.z + nz * (q.e.hw + 1.7) } }; }
// Algemas: devolve a função que as tira. Saem sempre no fim da missão
export function algema(m) { const p = m.p, A = m.g.audio, ant = p.poseExtra; let on = true; p.poseExtra = { ...ant, algemado: 1 }; const som = f => { A.tone?.(f, f * 0.8, 0.04, 0.07, 'square'); A.burst?.(0.03, 4200, 2000, 0.1, 'highpass', 1, 0.05); }; som(2300); const tira = () => { if (!on) return; on = false; p.poseExtra = ant?.algemado ? null : ant ?? null; som(1700); }; m.noFim(tira); return tira; }
// Com o ecrã escuro, passa para uma sala. rua: o sítio lá de fora a que ela pertence; P: onde fica o jogador (na sala)
export async function paraSala(m, id, rua, P) {
  const g = m.g, n = m.n, p = m.p; g.fade(1); await m.dorme(0.5); if (n.dentro) n.dentro.sai({ ja: true }); if (p.car) p.exit(); g.cut = false; p.preso = false; n.vista = null; p.b.root.visible = true; p.place(rua.x, (rua.y ?? m.chao(rua.x, rua.z)) + 0.05, rua.z, rua.yaw || 0); g.focus.copy(p.pos);
  for (let i = 0; i < 40 && p.st !== 'foot'; i++) await m.dorme(0.1); if (!await n.entra(id, { calado: true })) m.falha('A porta não abriu'); const s = n.dentro; if (P) ponho(m, s, P); return s;
}
// Põe o jogador num ponto da sala onde está
export function ponho(m, s, P) { const p = m.p, q = s.mundo(P.x, 0.06, P.z); p.place(q.x, q.y, q.z, P.yaw || 0); p.cam.yaw = P.cam ?? P.yaw ?? 0; p.cam.t = null; }
// Sai da sala sem passar pela porta e aparece na rua (chamar com o ecrã escuro)
export function paraRua(m, q, yaw = 0) { const g = m.g, n = m.n, p = m.p; if (n.dentro) n.dentro.sai({ ja: true }); if (p.car) p.exit(); g.cut = false; n.vista = null; p.b.root.visible = true; p.place(q.x, (q.y ?? m.chao(q.x, q.z)) + 0.05, q.z, yaw); p.cam.yaw = yaw; p.cam.t = null; g.focus.copy(p.pos); g.sky.envT = 99; }
// Se a missão acabar com o jogador metido numa destas salas, volta a pôr toda a gente na rua
export function semFicarDentro(m, ids, rua) { m.noFim(() => { const n = m.n, p = m.p; n.vista = null; p.b.root.visible = true; if (!n.dentro || !ids.includes(n.dentro.id)) return; paraRua(m, rua(), rua().yaw || 0); }); }
// Câmara parada enquanto f decorre
export async function comVista(m, de, olha, fov, f, cine) { const g = m.g, n = m.n, c1 = n.cine; if (cine) n.cine = true; const c0 = g.camera, f0 = c0.fov, ant = n.vista, D = V(...de), O = V(); n.vista = c => { const q = olha?.pos; if (q) O.set(q.x, q.y + (olha.alto ?? 1.4), q.z); else O.set(...olha); c.position.copy(D); c.lookAt(O); if (fov && c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }; try { return await f(); } finally { n.vista = ant || null; n.cine = c1; if (c0.fov !== f0) { c0.fov = f0; c0.updateProjectionMatrix(); } m.p.cam.t = null; } }
// Alguém anda por pontos certos, sem se desviar (salas e palcos). L: [[x, z]…] no mundo
export async function passeia(m, e, L, v = 1.3, yaw) { for (const [x, z] of L) { let t = 0; e.face = false; e.st = 'idle'; e.wt = 1e9; e.ia = () => ({ tx: x - e.pos.x, tz: z - e.pos.z, sp: v, k: 7 }); await m.espera(dt => { t += dt; e.tr = 9; e.rodeio = 0; e.bate = false; return e.gone || hypot(x - e.pos.x, z - e.pos.z) < 0.28 || t > 7; }); if (e.gone) return; if (t > 7) { e.pos.x = x; e.pos.z = z; } } e.ia = null; e.sp = 0; if (yaw !== undefined) e.yaw = yaw; }
// Várias coisas para fazer por qualquer ordem: L = [{ a: pessoa ou ponto, t: texto da tecla, f(a), r, alt }]
export async function todos(m, L, txt) { const F = new Set(); while (F.size < L.length) { if (txt) m.obj(typeof txt === 'function' ? txt(F.size) : txt); let k = -1; await m.espera(() => { const P = m.p.pos; let alvo = null, md = 1e9; for (const [i, q] of L.entries()) { if (F.has(i)) continue; const a = q.a.pos || q.a, d = hypot(a.x - P.x, a.z - P.z); if (d < md) { md = d; alvo = q; } if (d < (q.r || 2) && !m.p.car && m.n.accao(`t:${i}`, q.t, { d: d - 4 })) k = i; } if (alvo) { m.marcaEm(alvo.a, alvo.anel || 0.9, alvo.alt); if (!m.n.dentro) m.g.setRoute((alvo.a.pos || alvo.a).x, (alvo.a.pos || alvo.a).z, true); } return k >= 0; }); m.semMarca(); m.obj(''); F.add(k); await L[k].f(L[k].a); } }
// O telemóvel ficou com outra pessoa: nem chamadas nem lanterna, até chamar a função devolvida
export function semFone(m, txt = 'O telemóvel ficou na esquadra') { const g = m.g, n = m.n, I = g.input; let on = true, av = 0; n.m.telemovel?.fecha?.(); if (n.m.apagao) n.m.apagao.tocha = false; m.junto(m.espera(() => { if (!on) return true; if (I.hit.KeyB || I.hit.KeyL) { I.hit.KeyB = I.hit.KeyL = 0; if (g.time > av) { av = g.time + 3; g.hud.toast(txt, 'alerta'); } } return false; })); return () => { on = false; }; }
// Pessoa numa sala, em coordenadas dela
export function naSala(m, s, look, x, z, yaw, o = {}) { const q = s.mundo(x, 0, z); return m.pessoa(look, q.x, q.z, yaw, { y: ALTO + (o.alto || 0), nome: o.nome, face: o.face ?? false, set: { sala: s.id, variante: o.v || 0, ...(o.senta && { senta: o.senta }), ...o.set } }); }
// Apaga ou acende uma sala inteira: devolve on(true|false)
export function luzDaSala(m, s, escuro = [0.035, 0.045, 0.07], ficam = () => 0) { const L0 = s.def.luz, K = s.focos.map(f => f.k), N = s.grupo.children.filter(o => o.material === m.g.M.neon), on = v => { s.def.luz = v ? L0 : escuro; s.focos.forEach((f, i) => { f.k = v ? K[i] : ficam(i, K[i]); }); for (const o of N) o.visible = v; if (m.n.dentro === s) s.luzes(); }; m.noFim(() => on(true)); return on; }
// Brilhos pequenos (velas, faíscas, lâmpadas) enquanto a missão durar. f(nuvem, dt) usa nuvem.add. Devolve quem os apaga
export function brilho(m, f) { const L = m.g.fx.extra ||= [], tira = () => { const i = L.indexOf(f); if (i >= 0) L.splice(i, 1); }; L.push(f); m.noFim(tira); return tira; }
// Relógio que pára enquanto se conversa: ler devagar não faz perder a missão
export function relogio(m, seg, msg) { m.relogio(seg, msg); m.junto(m.espera(dt => { const c = m.M.clock; if (!c || c.msg !== msg) return true; if (m.n.falando || m.n.pilha.length || m.g.cut) c.end += dt || 0; return false; })); }
export { ALTO, V };
