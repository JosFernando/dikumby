// A pelada do bairro no campo de terra: duas equipas de adultos, guarda-redes, passes, remates, golos a sério e uma
// bancada que se levanta. O jogador pode entrar em campo: quem chega à bola a correr leva-a, e um golo dele também conta.
import { traje } from './multidao.js';
import { clamp } from '../util.js';
const { sin, cos, hypot, abs, min, max, sign, PI } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
// Centro do campo, meio comprimento e meia largura, meia baliza; lugares de uma equipa que ataca para +z
const X = 175, Z = 300, A = 25.6, B = 37.6, GOL = 3.5, POSTO = [[0, -35.6], [-12, -20], [12, -18], [-15, -4], [14, -2], [1, 11]], NOMES = ['Mabangas FC', 'Fúria do Beco'], RUA = [[220.5, 346], [220.5, 254]];
const DIZ = { golo: ['GOLOOO!', 'Entrou! Entrooou!', 'Eu disse que era golo!', 'Que balázio, wi!', 'Assim sim, assim é que é!'], fora: ['Quem chutou que a vá buscar!', 'Essa até a minha avó marcava!', 'Para as nuvens!', 'A baliza é mais em baixo, wi!'], defesa: ['Que mãos! Que mãos!', 'O guarda-redes dormiu!', 'Defendeu com a cara!', 'Que guarda-redes!', 'Parece uma parede!'], teu: ['Quem é {essa|esse}?! Contratem já!', 'E só veio ver o jogo!', 'Golo d{a|o} reforço! Que craque!', 'Vem jogar connosco aos domingos!'] };

// As bolas que a cidade deixa no meio do campo passam para junto da bancada: lá dentro só rola a do jogo
export function arrumaBolas(c) { let k = 0; for (const p of c.props) if (p[0] === 'ball' && abs(p[1] - X) < 26 && abs(p[3] - Z) < 38) { p[1] = X + 28.3 + k * 0.35; p[3] = Z - 9 + k++ * 0.8; } }

// Uma jogada de cada vez: b é a bola, G o grupo dos doze, ve diz se se vê
export function regras(M, G, dt, ve) {
  const g = M.g, b = G.bola, J = g.player, T = g.time; if (b.y0 === undefined) { b.y0 = g.city.ground(X, Z); b.pausa = 0; b.x = X; b.z = Z; b.vx = b.vz = b.vy = 0; G.placar = [0, 0]; }
  if (b.pausa > 0) { b.pausa -= dt; if (b.pausa <= 0) { b.x = X; b.z = Z; b.y = 0.11; b.vx = b.vy = b.vz = 0; b.dono = null; } }
  b.t -= dt; const at = Math.exp(-dt * (b.y < 0.15 ? 0.62 : 0.12)); b.vx *= at; b.vz *= at; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y < 0.11) { b.y = 0.11; b.vy = abs(b.vy) * 0.46; if (b.vy < 0.6) b.vy = 0; }
  if (!b.pausa || b.pausa < 0) {
    const dx = b.x - X, dz = b.z - Z; if (abs(dx) > A) { b.x = X + sign(dx) * A; b.vx = -sign(dx) * rnd(2, 4); b.vy = 1; }
    if (abs(dz) > B) { const s = sign(dz), q = s > 0 ? 0 : 1; if (abs(dx) < GOL && b.y < 2.35) golo(M, G, q); else { if (abs(dx) < 11 && G.d < 60) diz(M, G, DIZ.fora); b.x = X + clamp(dx, -5, 5); b.z = Z + s * (B - 2.4); b.y = 0.11; b.vx = b.vz = b.vy = 0; b.t = 0.7; b.falta = 1 - q; } }
  }
  // Quem vai à bola: o mais perto de cada equipa; os outros sobem e descem com o jogo
  const p = [null, null], m = [1e9, 1e9], fx = b.x + b.vx * 0.35, fz = b.z + b.vz * 0.35; for (const e of G.g) { if (e.fora || e.foge) continue; const gr = e.i < 2, d = hypot(e.pos.x - fx, e.pos.z - fz) + (gr ? 3 : 0) + (b.falta === 1 - e.eq ? 5 : 0); if (d < m[e.eq]) { m[e.eq] = d; p[e.eq] = e; } }
  for (const e of G.g) { const s = e.eq ? -1 : 1; if (b.pausa > 0) { e.ax = e.hx; e.az = e.hz; e.av = 2.6; continue; } if (e.i < 2) { const perto = abs(b.z - (Z - s * B)) < 9; e.ax = X + clamp((b.x - X) * 0.35, -GOL + 0.4, GOL - 0.4); e.az = Z - s * (B - (perto ? 1.1 : 2.4)); e.av = perto ? 5 : 2.2; if (e === p[e.eq] && hypot(b.x - e.pos.x, b.z - e.pos.z) < 3.4) { e.ax = fx; e.az = fz; e.av = 5.6; } continue; } if (e === p[e.eq]) { e.ax = fx; e.az = fz; e.av = 5.5; } else { e.ax = clamp(e.hx + (b.x - X) * 0.42 + sin(T * 0.4 + e.sem * 9) * 1.6, X - A, X + A); e.az = clamp(e.hz + (b.z - Z) * 0.55 + cos(T * 0.5 + e.sem * 7) * 1.6, Z - B + 2, Z + B - 2); e.av = 3.4; } }
  for (let i = 1; i < G.g.length; i++) { const e = G.g[i]; if (!e.fora) for (let j = 0; j < i; j++) { const q = G.g[j], x = e.pos.x - q.pos.x, z = e.pos.z - q.pos.z, d = hypot(x, z); if (d < 0.75 && !q.fora) { const f = (0.75 - d) / (d || 1) * min(0.5, dt * 5); e.pos.x += (x || 0.02) * f; e.pos.z += z * f; q.pos.x -= (x || 0.02) * f; q.pos.z -= z * f; } } }
  // O jogador leva a bola com o pé e remata quando vem a correr
  if (!J.car && !(b.pausa > 0) && b.y < 0.9 && J.st === 'foot') { const d = hypot(J.pos.x - b.x, J.pos.z - b.z), v = hypot(J.vel.x, J.vel.z); if (d < 0.62 && v > 0.6 && T > (b.tj || 0)) { const k = v > 5 ? 2.15 : 1.4; b.vx = J.vel.x * k; b.vz = J.vel.z * k; b.vy = v > 5 ? rnd(1.6, 3) : 0.5; b.t = 0.35; b.tj = T + 0.3; b.dono = J; b.falta = undefined; g.audio.burst(0.06, 200, 90, 0.2); if (!G.entrou) { G.entrou = T; g.hud.toast('Estás na pelada. Corre para a bola!', 'bom'); g.n.ensina('gente:pelada'); } } }
  if (b.t < 0 && !(b.pausa > 0) && !G.sai) for (const k of Math.random() < 0.5 ? [0, 1] : [1, 0]) {
    const e = p[k]; if (!e || hypot(e.pos.x - b.x, e.pos.z - b.z) > (e.i < 2 ? 1.35 : 0.85) || b.y > (e.i < 2 ? 2.1 : 0.9)) continue; const s = k ? -1 : 1, gz = Z + s * B, falta = abs(gz - b.z), forte = e.i < 2 && hypot(b.vx, b.vz) > 7; let x, z, v, y; b.falta = undefined; b.dono = e;
    if (e.i < 2) { const a = pick(G.g.filter(q => q.eq === k && q.i > 5)); x = (a?.pos.x ?? X) - b.x; z = (a?.pos.z ?? Z) - b.z; v = 15; y = rnd(4, 6); if (forte && G.d < 60 && Math.random() < 0.6) diz(M, G, DIZ.defesa); }
    else if (falta < 17 && Math.random() < (falta < 9 ? 0.75 : 0.34)) { const c = Math.random() < 0.5 ? rnd(-3.1, 3.1) : rnd(-8, 8); x = X + c - b.x; z = gz + s - b.z; v = rnd(14, 19); y = rnd(0.6, 3.4); }
    else { const L = G.g.filter(q => q.eq === k && q !== e && q.i > 1 && !q.fora && (q.pos.z - e.pos.z) * s > -6), a = L.length && Math.random() < 0.62 ? pick(L) : null; if (a) { x = a.pos.x + a.sp * sin(a.yaw) * 0.5 - b.x; z = a.pos.z + a.sp * cos(a.yaw) * 0.5 - b.z; v = clamp(4 + hypot(x, z) * 0.68, 5, 15); y = Math.random() < 0.3 ? rnd(2, 4.4) : 0.4; } else { x = (X - b.x) * (falta < 18 ? 0.5 : 0.05) + rnd(-3.5, 3.5); z = s * 7; v = rnd(5.2, 6.6); y = 0.3; } }
    const d = hypot(x, z) || 1; b.vx = x / d * v; b.vz = z / d * v; b.vy = y; b.t = 0.4; if (ve && G.d < 60) g.audio.burst(0.05, 190, 90, 0.05 + 0.16 / (1 + G.d * 0.07)); break;
  }
  const o = G.malha ||= M.bola(); o.visible = ve && G.d < 130; o.position.set(b.x, b.y0 + b.y, b.z); o.rotation.x += b.vz * dt * 7; o.rotation.z -= b.vx * dt * 7;
}
function golo(M, G, q) {
  const g = M.g, b = G.bola, J = g.player, meu = b.dono === J && !J.car; G.placar[q]++; b.pausa = 5; b.vx *= 0.15; b.vz *= 0.15; b.vy = 0; G.reage('golo', 4.2, q); const C = M.L.find(c => c.id === 'pelada:bancada'); C?.reage('golo', 5, q); if (G.d < 90) { M.clamor(G.d, 1); diz(M, G, meu ? DIZ.teu : DIZ.golo); } if (G.d < 45 || meu) g.hud.toast(`${NOMES[0]} ${G.placar[0]} · ${G.placar[1]} ${NOMES[1]}`, 'bom'); if (meu) { g.stats.golos = (g.stats.golos || 0) + 1; g.audio.success(); G.gente.reac.foi('golo', J.pos); }
}
// Quem fala é alguém da bancada, ou um jogador se ela estiver vazia
function diz(M, G, L) { const T = M.g.time; if (T < (G.td || 0)) return; const C = M.L.find(c => c.id === 'pelada:bancada'), L1 = (G.ditas ||= []), e = pick((C?.viva && C.q ? C : G).g.filter(q => !q.fora && q.dc < 45)); if (!e) return; const t = pick(L.filter(t => !L1.includes(t))) || pick(L); L1.push(t); if (L1.length > 4) L1.shift(); G.td = T + 5; M.g.vida.fala.diz(e, G.gente.conv.af(t, e), 2.6); }

export class Pelada {
  constructor(G) {
    const g = this.g = G.g; this.G = G; const verde = '#2f7a46', am = '#f0c23a', ver = '#c43a2c', pr = '#1b1c20', eq = [[['p10', 'adulto'], ['p2', 'jovem'], ['p4', 'jovem'], ['p12', 'jovem']].map(([l]) => traje(l, am, verde)), [['p10', 'adulto'], ['p4', 'jovem'], ['p2', 'jovem'], ['p12', 'jovem']].map(([l]) => traje(l, ver, pr))], quando = () => this.ha();
    if (g.city.ground(X, Z) > 0.5) return; this.jogo = G.grupo({ id: 'pelada', x: X, z: Z, raio: 40, n: 12, pose: 'joga', equipas: eq, regras, vem: RUA, quando, chegam: q => { q.placar = [0, 0]; q.entrou = 0; if (q.bola) { q.bola.pausa = 0; q.bola.x = X; q.bola.z = Z; q.bola.vx = q.bola.vz = 0; } } }); this.jogo.gente = G; for (const e of this.jogo.g) { const [a, b] = POSTO[(e.i / 2) | 0], s = e.eq ? -1 : 1; e.hx = X + a * s; e.hz = Z + b * s; }
    const L = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 12; i++) if ((i * 7 + k * 5) % 11 < 6) L.push([205.32 + k * 1.2, 0.25 + k * 0.55, 279 + i * 3.7 + ((i * 13 + k * 7) % 5) * 0.28, -PI / 2]); this.bancada = G.grupo({ id: 'pelada:bancada', x: 207, z: 300, raio: 25, n: 24, lugares: L, pose: 'senta', degrau: true, lados: 2, vem: RUA, quando });
  }
  // Fim da tarde nos dias úteis, de manhã e de tarde ao sábado e ao domingo; com chuva a sério ninguém joga
  ha() { const g = this.g, h = g.sky.hour, d = this.G.dia(); if (g.sky.rain > 0.35) return false; return d > 0 && d < 6 ? h > 16.4 && h < 18.5 : (h > 8.6 && h < 11.2) || (h > 15 && h < 18.4); }
}
