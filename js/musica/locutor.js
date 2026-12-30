// Quem fala na rádio: vozes gravadas, uma por frase (assets/musicas/fala_*.mp3), que só vêm da internet quando vão ser ditas.
// A gravação encontra-se pelo próprio texto. Uma frase sem gravação, ou sem rede, aparece só escrita, ao passo de quem lê.
import { gravado } from './sons.js';
import { FALAS } from './lista_falas.js';
export const chave = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
// Quanto tempo leva cada palavra, em sílabas: serve para a legenda acompanhar a voz
function passos(p) {
  const P = p.split(/\s+/).filter(Boolean), w = []; let t = 0; for (const x of P) { w.push(t); t += Math.max(1, (x.toLowerCase().match(/[aeiouyáàãâéêíóôõúü]+/g) || []).length) + (/…["»)]*$/.test(x) ? 2.4 : /[.!?]["»)]*$/.test(x) ? 1.8 : /[,;:]["»)]*$/.test(x) ? 0.8 : 0); } return { P, w, t: t || 1 };
}
const OFF = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;

export class Locutor {
  // A mesa de som; destino: por onde a voz sai; legenda(quem, partes): chamada quando muda o que se lê
  constructor(A, destino, legenda) {
    this.A = A; this.legenda = legenda; const C = A.ctx, a = C.createBiquadFilter(), b = C.createBiquadFilter(), c = C.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 130; b.type = 'peaking'; b.frequency.value = 2600; b.Q.value = 0.7; b.gain.value = 3; c.type = 'lowpass'; c.frequency.value = 8500; this.boca = a; this.e = C.createGain(); this.e.connect(a); a.connect(b).connect(c).connect(destino); this.fila = []; this.modo = 'gravada'; this.m = new Map(); this.vem = new Map();
  }
  get fala() { return !!this.act || this.fila.length > 0; }
  // linhas: [{ nome, texto, cor }]; promete quando acabar tudo (ou for calado)
  diz(linhas) { return new Promise(ok => { const L = linhas.map(l => ({ ...l })); if (!L.length) { ok(false); return; } L[L.length - 1].ok = ok; this.fila.push(...L); }); }
  // Parte o texto em legendas curtas, sem cortar frases a meio
  parte(t) { const L = []; let a = ''; for (const f of t.match(/[^.!?…]+[.!?…]+["»)]*|[^.!?…]+$/g) || [t]) { const x = f.trim(); if (!x) continue; if (a && (a + ' ' + x).length > 84) { L.push(a); a = x; } else a = a ? a + ' ' + x : x; } if (a) L.push(a); return L.flatMap(x => { if (x.length <= 104) return [x]; const m = x.lastIndexOf(',', x.length * 0.62); return m > 20 ? [x.slice(0, m + 1), x.slice(m + 1).trim()] : [x]; }); }
  tem(l) { const k = chave(l.texto); return this.modo !== 'legenda' && this.A.som.vozes > 0.02 && this.A.vol > 0.01 && this.A.music > 0.02 && !navigator.connection?.saveData && FALAS[k] ? k : null; }
  // A gravação de uma frase, já aberta. As últimas ficam à mão
  traz(k) {
    if (this.m.has(k)) return Promise.resolve(this.m.get(k)); let p = this.vem.get(k); if (p) return p; p = (async () => { try { const d = await gravado('assets/musicas/fala_' + k + '.mp3', 1), b = await (this.C ||= new OFF(1, 1, 24000)).decodeAudioData(d); this.m.set(k, b); if (this.m.size > 8) this.m.delete(this.m.keys().next().value); return b; } catch { return null; } finally { this.vem.delete(k); } })(); this.vem.set(k, p); return p;
  }
  comeca(l) {
    const C = this.A.ctx, k = this.tem(l); this.act = l; l.partes = this.parte(l.texto); l.i = -1; l.h = []; l.fim = Infinity; const lida = () => this.marca(l, C.currentTime + 0.1, l.texto.length / 15 + 0.7); if (!k) { lida(); return; }
    Promise.race([this.traz(k), new Promise(r => setTimeout(r, 5000))]).then(b => { if (this.act !== l) return; if (!b) { lida(); return; } const o = l.o = C.createBufferSource(), t0 = C.currentTime + 0.05; o.buffer = b; o.connect(this.e); o.start(t0); this.marca(l, t0, b.duration); });
    const s = this.fila[0], q = s && this.tem(s); if (q) this.traz(q);
  }
  // Reparte as palavras pelo tempo que a frase dura
  marca(l, t0, dur) { const Q = l.partes.map(passos), k = dur / Q.reduce((s, q) => s + q.t, 0); let t = t0; l.h = Q.map(q => { const H = { t0: t, P: q.P, tw: q.w.map(x => t + x * k) }; t += q.t * k; H.fim = t; return H; }); l.fim = t + 0.12; }
  // Chamado a cada fotograma: acerta a legenda com o que se está a ouvir
  update() {
    const agora = this.A.ctx.currentTime; if (!this.act) { const l = this.fila.shift(); if (!l) return; this.comeca(l); } const l = this.act; for (let i = l.h.length - 1; i >= 0; i--) if (agora >= l.h[i].t0 - 0.05) { if (l.i !== i) { l.i = i; this.legenda?.(l, l.h[i], i); } break; }
    if (agora > l.fim) { this.act = null; const ok = l.ok; if (!this.fila.length) this.legenda?.(null); ok?.(true); }
  }
  // Cala-se já (mudança de estação, chamada, porta que se fecha)
  cala() { const L = this.act ? [this.act, ...this.fila] : this.fila; this.act = null; this.fila = []; const C = this.A.ctx, e = this.e; e.gain.setTargetAtTime(0, C.currentTime, 0.03); setTimeout(() => { e.disconnect(); for (const l of L) try { l.o?.stop(); } catch { /* já tinha acabado */ } }, 400); this.e = C.createGain(); this.e.connect(this.boca); this.legenda?.(null); for (const l of L) l.ok?.(false); }
}
