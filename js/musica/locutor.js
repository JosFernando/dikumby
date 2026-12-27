// Quem fala na rádio. Por omissão é um murmúrio: as sílabas verdadeiras do texto, cantadas com vogais sintéticas, a tempo e
// com a melodia da frase, por baixo da legenda. Com a opção ligada fala a voz do navegador, só se for local e em português.
import { clamp } from '../util.js';
const TIRA = { á: 'a', à: 'a', ã: 'n', â: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', õ: 'n', ú: 'u', ü: 'u' }, NUCLEO = /[aeiouyáàãâéêíóôõúü]+/g;
// Sílabas de um texto: [{ v vogal, c consoante antes ('p' seca, 's' de sopro, 'm' de nariz, 'l' líquida, ''), f forte, w palavra, fim pausa depois }]
export function silabas(texto) {
  const S = [], P = texto.split(/\s+/).filter(Boolean); P.forEach((p, w) => {
    const limpa = p.toLowerCase().replace(/[^a-zçáàãâéêíóôõúü]/g, ''), N = [...limpa.matchAll(NUCLEO)], fim = /[.!?…]["»)]*$/.test(p) ? (/…["»)]*$/.test(p) ? 0.42 : 0.3) : /[,;:]["»)]*$/.test(p) ? 0.15 : 0; if (!N.length) { if (S.length) S[S.length - 1].fim = Math.max(S[S.length - 1].fim, fim); return; }
    let forte = N.findIndex(m => /[áàãâéêíóôõú]/.test(m[0])); if (forte < 0) forte = /([rlzxiu]|im|um|ins|uns)$/.test(limpa) || N.length === 1 ? N.length - 1 : N.length - 2; const curta = N.length === 1 && limpa.length < 4;
    N.forEach((m, i) => { const a = i ? N[i - 1].index + N[i - 1][0].length : 0, c = limpa.slice(a, m.index), depois = limpa.slice(m.index + m[0].length), u = c.slice(-1), h = c.slice(-2); let v = m[0]; if (/^(qu|gu)$/.test(limpa.slice(Math.max(0, m.index - 1), m.index) + v[0]) && v.length > 1) v = v.slice(1); let k = [...v].map(x => TIRA[x] || (x === 'y' ? 'i' : x)); const nasal = /^[mn]([^aeiouh]|$)/.test(depois); const vog = nasal ? 'n' : k.length > 1 && k[0] !== 'n' && 'aeo'.includes(k[0]) ? k[0] : k[k.length > 1 && 'iu'.includes(k[0]) ? 1 : 0];
      S.push({ v: 'aeioun'.includes(vog) ? vog : 'a', v2: k.length > 1 ? (k[k.length - 1] === vog ? null : k[k.length - 1]) : null, c: !c ? '' : /ch|[szxjçfv]/.test(h === 'nh' || h === 'lh' ? '' : u + (h === 'ch' ? 'ch' : '')) ? 's' : /[mn]/.test(u) || h === 'nh' ? 'm' : /[lr]/.test(u) || h === 'lh' ? 'l' : 'p', f: i === forte && !curta, w, fim: i === N.length - 1 ? fim : 0 }); });
    if (/[?]/.test(p)) S[S.length - 1].sobe = 1; if (/[!]/.test(p)) S[S.length - 1].grita = 1;
  }); return { S, P };
}
export const vozesLocais = () => { try { return (window.speechSynthesis?.getVoices() || []).filter(v => v.localService === true && /^pt([-_]|$)/i.test(v.lang)).sort((a, b) => /BR/i.test(a.lang) - /BR/i.test(b.lang)); } catch { return []; } };

export class Locutor {
  // A mesa de som; destino: por onde a voz sai; legenda(quem, partes, dita): chamada quando muda o que se lê
  constructor(A, destino, legenda) { this.A = A; this.legenda = legenda; const C = A.ctx, a = C.createBiquadFilter(), b = C.createBiquadFilter(), c = C.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 190; b.type = 'peaking'; b.frequency.value = 2100; b.Q.value = 0.7; b.gain.value = 5; c.type = 'lowpass'; c.frequency.value = 5200; this.boca = a; this.e = C.createGain(); this.e.connect(a); a.connect(b).connect(c).connect(destino); this.fila = []; this.modo = 'murmurio'; this.falhas = 0; this.longe = false; document.addEventListener('visibilitychange', () => { if (document.hidden) this.semVoz(); }); }
  get fala() { return !!this.act || this.fila.length > 0; }
  // linhas: [{ quem, nome, voz, texto }]; promete quando acabar tudo (ou for calado)
  diz(linhas) { return new Promise(ok => { const L = linhas.map(l => ({ ...l })); if (!L.length) { ok(false); return; } L[L.length - 1].ok = ok; this.fila.push(...L); }); }
  // Parte o texto em legendas curtas, sem cortar frases a meio
  parte(t) { const L = []; let a = ''; for (const f of t.match(/[^.!?…]+[.!?…]+["»)]*|[^.!?…]+$/g) || [t]) { const x = f.trim(); if (!x) continue; if (a && (a + ' ' + x).length > 84) { L.push(a); a = x; } else a = a ? a + ' ' + x : x; } if (a) L.push(a); return L.flatMap(x => { if (x.length <= 104) return [x]; const m = x.lastIndexOf(',', x.length * 0.62); return m > 20 ? [x.slice(0, m + 1), x.slice(m + 1).trim()] : [x]; }); }
  comeca(l, resto) {
    const C = this.A.ctx, t0 = C.currentTime + 0.12; this.act = l; l.partes = resto || this.parte(l.texto); l.i = -1; l.h = []; let t = t0; const vel = l.voz[1];
    for (const p of l.partes) { const q = silabas(p), H = { t0: t, S: q.S, P: q.P, tw: [], fim: 0 }; let ult = -1; q.S.forEach((s, i) => { const last = i === q.S.length - 1 || s.fim > 0.2; s.t = t; s.d = (s.f ? 1.2 : 0.86) * (last ? 1.45 : 1) * (0.93 + Math.random() * 0.14) / vel; if (s.w !== ult) { for (let w = ult + 1; w <= s.w; w++) H.tw[w] = t; ult = s.w; } t += s.d + s.fim * (5.4 / vel) ** 0.5; }); H.fim = t; l.h.push(H); t += 0.12; } l.fim = t; l.k = 0; l.j = 0; l.nav = false; if (!resto) this.navegador(l);
  }
  // Voz do navegador: só vozes instaladas no aparelho. O texto é sempre nosso, nunca de outros jogadores
  navegador(l) {
    if (this.modo !== 'navegador' || this.longe || this.falhas > 2 || !window.speechSynthesis) return; const V = vozesLocais(), C = this.A.ctx; if (!V.length) return;
    const grave = l.voz[0] < 160, homem = x => /male|homem|duarte|cristiano|daniel|jorge|helio|hélio|antonio|antónio|joaquim/i.test(x.name) && !/female|mulher/i.test(x.name), v = V.find(x => homem(x) === grave) || V[0]; l.nav = true; l.n = 0; l.fim = Infinity;
    const prox = () => {
      if (l.n >= l.partes.length) { l.fim = 0; return; } const u = this.u = new SpeechSynthesisUtterance(l.partes[l.n].replace(/[«»]/g, '')), minha = () => this.act === l && l.nav && this.u === u; u.voice = v; u.lang = v.lang; u.rate = clamp(l.voz[1] / 5.3, 0.7, 1.35); u.pitch = clamp(l.voz[0] / (grave ? 125 : 195), 0.6, 1.6); u.volume = clamp(this.nivel ?? 1, 0, 1); l.tv = C.currentTime; l.falou = false;
      u.onstart = () => { if (minha()) { l.falou = true; this.mostra(l, l.n); } }; u.onend = () => { if (minha()) { this.falhas = 0; l.n++; prox(); } }; u.onerror = () => { if (minha()) { this.falhas++; this.semVoz(); } }; speechSynthesis.speak(u);
    }; prox();
  }
  // A voz do navegador falhou, ou já não pode falar daqui: o que falta da frase passa a murmúrio
  semVoz() { const l = this.act; if (!l?.nav) return; l.nav = false; this.u = null; try { speechSynthesis.cancel(); } catch { /* sem voz */ } const resto = l.partes.slice(l.n); if (resto.length) this.comeca(l, resto); else l.fim = 0; }
  mostra(l, i) { if (l.i === i) return; l.i = i; this.legenda?.(l, l.h[i], i); }
  // Chamado a cada fotograma: marca as sílabas com avanço e acerta a legenda com o que se está a ouvir
  update() {
    const C = this.A.ctx, agora = C.currentTime; if (!this.act) { const l = this.fila.shift(); if (!l) return; this.comeca(l); } const l = this.act; if (l.nav) { if (this.longe) this.semVoz(); else if (agora - l.tv > (l.falou ? 5 + l.partes[Math.min(l.n, l.partes.length - 1)].length * 0.14 : 3)) { this.falhas++; this.semVoz(); } } else { while (l.k < l.h.length) { const H = l.h[l.k], s = H.S[l.j]; if (!s) { l.k++; l.j = 0; continue; } if (s.t > agora + 0.5) break; if (this.modo !== 'legenda') this.sil(s, l, H, l.j); l.j++; } for (let i = l.h.length - 1; i >= 0; i--) if (agora >= l.h[i].t0 - 0.05) { this.mostra(l, i); break; } }
    if (agora > l.fim) { this.act = null; const ok = l.ok; if (!this.fila.length) this.legenda?.(null); ok?.(true); }
  }
  // Uma sílaba: consoante curta e vogal com a altura da frase
  sil(s, l, H, j) {
    const A = this.A, C = A.ctx, [f0, , bal, rouca] = l.voz, t = Math.max(s.t, C.currentTime + 0.005), n = H.S.length, u = j / Math.max(1, n - 1), pre = f0 < 160 ? 'l_' : 'k_', q = A.banco.m.get(pre + s.v); if (!q) { A.forja.pede([pre + s.v], true); return; } let h = 1.07 - 0.17 * u + (s.f ? 0.13 * bal : -0.04 * bal) + (Math.random() - 0.5) * 0.05; const perg = H.S[n - 1].sobe, excl = H.S[n - 1].grita; if (perg && u > 0.8) h += 0.32 * (u - 0.7) * 3 * bal; if (excl) h += 0.09 * (1 - u) + 0.05; const f = f0 * h / q.n, d = s.d;
    const o = C.createBufferSource(), g = C.createGain(); o.buffer = q.b; o.loop = true; o.loopStart = q.l[0]; o.loopEnd = q.l[1]; o.playbackRate.setValueAtTime((this.ultF || f) * 0.4 + f * 0.6, t); o.playbackRate.exponentialRampToValueAtTime(f, t + d * 0.35); o.playbackRate.exponentialRampToValueAtTime(f * (s.sobe ? 1.2 : 0.95), t + d); this.ultF = f; const v = 0.62 * (s.f ? 1 : 0.72) * (0.9 + Math.random() * 0.2), G = g.gain, at = s.c === 'p' ? 0.012 : s.c === 's' ? 0.03 : 0.022, ini = t + (s.c === 'p' ? 0.022 : s.c === 's' ? 0.045 : 0); G.setValueAtTime(s.c === 'm' || s.c === 'l' ? v * 0.35 : 0.0001, ini); G.linearRampToValueAtTime(v, ini + at); G.setValueAtTime(v, Math.max(ini + at + 0.004, t + d * 0.62)); G.linearRampToValueAtTime(s.fim ? 0.0001 : v * 0.28, t + d * (s.fim ? 1.02 : 0.98)); G.linearRampToValueAtTime(0.0001, t + d + 0.03); o.connect(g).connect(this.e); o.start(ini); o.stop(t + d + 0.05);
    if (s.v2 && d > 0.11) { const q2 = A.banco.m.get(pre + s.v2); if (q2) { const o2 = C.createBufferSource(), g2 = C.createGain(), m = t + d * 0.5; o2.buffer = q2.b; o2.loop = true; o2.loopStart = q2.l[0]; o2.loopEnd = q2.l[1]; o2.playbackRate.value = f * 0.98; g2.gain.setValueAtTime(0.0001, m); g2.gain.linearRampToValueAtTime(v * 0.6, m + 0.03); g2.gain.linearRampToValueAtTime(0.0001, t + d + 0.02); o2.connect(g2).connect(this.e); o2.start(m); o2.stop(t + d + 0.04); } }
    const sopro = (nome, r, vol, quando) => { const b = A.banco.m.get(nome); if (!b) return; const z = C.createBufferSource(), k = C.createGain(); z.buffer = b.b; z.playbackRate.value = r; k.gain.value = vol; z.connect(k).connect(this.e); z.start(quando); z.stop(quando + 0.12); }; if (s.c === 's') sopro('sq', 0.78 + Math.random() * 0.2, 0.34, t); else if (s.c === 'p') sopro('g_guarda', 2.6 + Math.random(), 0.16, t); if (rouca > 0.25 && s.f) sopro('sc', 0.55, 0.12 * rouca, ini);
  }
  // Cala-se já (mudança de estação, chamada, porta que se fecha)
  cala() { if (this.act?.nav) { this.act.nav = false; this.u = null; try { speechSynthesis.cancel(); } catch { /* sem voz */ } } const L = this.act ? [this.act, ...this.fila] : this.fila; this.act = null; this.fila = []; const C = this.A.ctx, e = this.e; e.gain.setTargetAtTime(0, C.currentTime, 0.03); setTimeout(() => e.disconnect(), 900); this.e = C.createGain(); this.e.connect(this.boca); this.legenda?.(null); for (const l of L) l.ok?.(false); }
}
