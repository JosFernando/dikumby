// Passar de uma música para a outra como um DJ: a segunda entra num tempo forte da primeira, à mesma velocidade, e só depois a primeira sai.
// Tudo se calcula pelas batidas já medidas (bpm e off); quem está ao lado da mesma coluna ouve a mesma passagem, porque o plano é igual para todos.
const SUAVE = 8; // segundos que a música nova leva a voltar à velocidade dela
// De a para b. sai: segundo de a onde b entra; ini: segundo de b onde se começa; r: velocidade de b na passagem; X: quanto dura; casa: as batidas juntam-se
export function par(a, b, curto = false) {
  if (!a.bpm || !b.bpm || a.minha || b.minha || a.cama || !(a.dur > 30) || !(b.dur > 30)) return { sai: (a.dur || 60) + 0.4, ini: 0, r: 1, X: 0, casa: false };
  const r = a.bpm / b.bpm, casa = Math.abs(r - 1) <= 0.085, tempo = 60 / a.bpm, X = (casa ? curto ? 4 : a.bpm > 105 ? 16 : 8 : 3) * tempo, off = a.off || 0, m = Math.floor((a.dur - 1.2 - X - off) / (tempo * 4)); return { sai: off + m * tempo * 4, ini: b.off || 0, r: casa ? r : 1, X, casa };
}
// Segundos de música gastos em t segundos depois de entrar: à velocidade r durante a passagem, e daí até 1 devagar
const gasto = (p, t) => { const { r, X } = p; if (t <= X) return r * t; const u = Math.min(t - X, SUAVE); return r * X + r * u + (1 - r) * u * u / (2 * SUAVE) + Math.max(0, t - X - SUAVE); };
export const ritmo = (p, t) => t <= p.X ? p.r : p.r + (1 - p.r) * Math.min(1, (t - p.X) / SUAVE);
// A volta inteira de uma lista: quanto tempo fica cada música e como se passa à seguinte
export function planeia(L, curto = false) {
  const n = L.length, P = L.map((f, i) => par(f, L[(i + 1) % n], curto)), s = L.map((f, i) => { const e = P[(i + n - 1) % n], quer = P[i].sai - e.ini, fixo = gasto(e, e.X + SUAVE); return { i, f, e, p: P[i], T: Math.max(5, quer - fixo + e.X + SUAVE) }; }); return { L, n, s, tot: s.reduce((a, q) => a + q.T, 0) };
}
// O que se ouve no segundo u da volta, começando na música i0
export function agora(M, u, i0 = 0) { u = ((u % M.tot) + M.tot) % M.tot; for (let k = 0; k < M.n * 2; k++) { const s = M.s[(i0 + k) % M.n]; if (u < s.T) return { s, pos: s.e.ini + gasto(s.e, u), u }; u -= s.T; } return { s: M.s[i0 % M.n], pos: M.s[i0 % M.n].e.ini, u: 0 }; }

// A passagem a acontecer: dois tocadores ao mesmo tempo. passo() devolve true quando acaba
export class Passagem {
  constructor(a, b, p, i, filtros, ctx) {
    this.a = a; this.b = b; this.p = p; this.i = i; this.t = 0; this.certo = false; this.erro = 0; if (filtros) { const F = () => { const f = ctx.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 170; f.gain.value = 0; return f; }; this.fa = F(); this.fb = F(); this.fb.gain.value = -20; }
  }
  liga(destino) { this.d = destino; if (!this.fa) return; this.fa.connect(destino); this.fb.connect(destino); this.a.muda(this.fa); this.b.muda(this.fb); }
  passo(t) {
    const { a, b, p } = this; if (b.perdeu || b.morto || !a.a) return 'falhou'; if (!b.toca || !b.a) return a.acabou ? 'falhou' : false; const pa = a.onde(t).seg, x = pa - p.sai, pb = b.onde(t).seg;
    if (!this.certo) { /* encosta ao sítio certo uma vez; o resto acerta-se na velocidade, sem saltos */ this.certo = true; const q = p.ini + p.r * Math.max(0, x + 0.03); if (Math.abs(q - pb) > 0.05) { b.a.currentTime = q; return false; } }
    const e = this.erro = p.casa ? p.ini + p.r * x - pb : 0; b.vel(p.r * (1 + Math.max(-0.06, Math.min(0.06, e * 1.2)))); const k = Math.max(0, Math.min(1, (x - (p.s || 0)) / (p.X - (p.s || 0)))), y = k * Math.PI / 2; a.volume(p.casa ? Math.cos(y) : Math.cos(Math.max(0, k - 0.3) / 0.7 * Math.PI / 2) ** 2, 0.05); b.volume(p.casa ? Math.sin(y) : Math.min(1, k * 3), 0.05);
    if (this.fa) { /* os graves trocam de dono a meio: dois bombos ao mesmo tempo embrulham-se */ const g = Math.max(0, Math.min(1, (k - 0.42) / 0.16)); this.fa.gain.value = -20 * g; this.fb.gain.value = -20 * (1 - g); } this.t = x; return k >= 1;
  }
  fim() { const { a, b, d } = this; a.cala(0.3); b.volume(1, 0.1); if (this.fa) { b.muda(d); const A = this.fa, B = this.fb; B.disconnect(); setTimeout(() => A.disconnect(), 900); } }
}
