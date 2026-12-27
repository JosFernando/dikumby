// Legendas: cada frase fica no ecrã o tempo de ser lida com calma. As compridas passam em partes, sem partir frases a meio
// quando dá, e a seguinte só entra quando a anterior acabou de se ler. J, ou um toque na legenda, passa à frente.
const $ = s => document.querySelector(s);
// Letras por segundo, conforme o que está escolhido nas Definições
export const RITMO = { devagar: 11, normal: 15, rapido: 20 };
const letras = g => RITMO[g?.opt?.texto] || RITMO.devagar;

// Segundos precisos para ler um texto
export const tempo = (g, t, base = 1.3, min = 2.8) => Math.max(min, base + String(t || '').length / letras(g));

// Parte um texto em bocados com menos de max letras, de tamanho parecido: primeiro nos pontos, depois nas vírgulas, por fim entre palavras
export function partes(t, max) {
  t = String(t ?? '').trim(); if (t.length <= max) return [t]; const n = Math.ceil(t.length / max), meta = t.length / n; let b = 0, bom = 1e9;
  for (const m of t.matchAll(/([.!?…»]|[,;:])?\s+/g)) { const i = m.index + (m[1] ? 1 : 0); if (i < 12 || t.length - i < 12) continue; const q = Math.abs(i - meta) / meta + (m[1] ? (/[,;:]/.test(m[1]) ? 0.28 : 0) : 0.6) + (i > max ? 1 : 0); if (q < bom) { bom = q; b = i; } }
  return b ? [t.slice(0, b).trim(), ...partes(t.slice(b), max)] : [t];
}

export class Legendas {
  constructor(g) { this.g = g; this.e = $('#say'); this.L = null; }
  // A frase que está no ecrã ainda não teve tempo de ser lida?
  get aLer() { return !!this.L && this.g.time < this.L.fim; }
  corta(txt) { const g = this.g, P = partes(txt, g.tel ? 92 : 128); return [P, P.map((p, i) => tempo(g, p, i ? 0.8 : 1.3, i ? 2.2 : 2.8))]; }
  // Quantos segundos vai levar a ler
  dura(txt) { return this.corta(txt)[1].reduce((a, b) => a + b, 0); }
  // Devolve a legenda (com .fim, a hora do jogo em que acaba de se ler). so: sai sozinha no fim
  poe(quem, txt, seg = 0, so = false) {
    if (!txt) { this.tira(); return null; } const [P, K] = this.corta(txt), s = K.reduce((a, b) => a + b, 0); if (seg > s) for (let i = 0; i < K.length; i++) K[i] *= seg / s;
    const L = this.L = { quem, P, K, i: 0, so }; this.conta(L); this.mostra(); return L;
  }
  conta(L) { const T = this.g.time; L.ini = T; L.vira = T + L.K[L.i]; L.fim = T; for (let j = L.i; j < L.K.length; j++) L.fim += L.K[j]; }
  mostra() { const e = this.e, L = this.L, s = e.lastElementChild; e.hidden = false; e.firstElementChild.textContent = L.quem || ''; s.textContent = L.P[L.i]; e.classList.toggle('mais', L.i < L.P.length - 1); if (L.i) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; } }
  // Passa já à parte seguinte; false se esta era a última
  vira() { const L = this.L; if (!L || L.i >= L.P.length - 1) return false; L.i++; this.conta(L); this.mostra(); return true; }
  // Deixa acabar de ler a que lá está; depois sai sozinha
  solta() { if (this.L) this.L.so = true; }
  // Só tira a que se pediu (ou qualquer uma, sem argumento)
  tira(L) { if (L && L !== this.L) return; this.L = null; this.e.hidden = true; this.e.classList.remove('mais'); }
  // Em cada imagem: a parte seguinte entra sozinha; nas que ninguém espera, J também passa à frente
  passo() { const L = this.L; if (!L) return; const T = this.g.time; if (L.so && T > L.ini + 0.3 && this.g.input.pressed('KeyJ')) { if (!this.vira()) this.tira(L); } else if (L.i < L.P.length - 1 && T > L.vira) this.vira(); else if (L.so && T > L.fim) this.tira(L); }
}
