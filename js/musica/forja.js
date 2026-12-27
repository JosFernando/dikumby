// Forja: pede as amostras ao operário (outro fio) e guarda-as no banco. Se o navegador não deixar criar o operário,
// fabrica-as aqui mesmo, uma de cada vez e só nos intervalos.
import { faz, R } from './sintese.js';
import { E } from './efeitos.js';
export class Forja {
  constructor(banco) { this.banco = banco; this.pedidas = new Set(); this.fila = []; this.espera = []; this.modo = 'operario'; this.ms = 0; this.folga = 60; this.liga(); }
  // via 0: o ficheiro directamente; via 1: por um embrulho, para as páginas fechadas numa caixa que recusam a primeira; depois disso, em casa
  liga(via = 0) {
    let w = null, morto = 0; const cai = () => { if (morto) return; morto = 1; clearInterval(this.guarda); try { w?.terminate(); } catch { /* já não existe */ } this.w = null; if (!via) { this.liga(1); return; } this.modo = 'casa'; this.fila = [...this.pedidas].filter(n => !this.banco.m.has(n)); this.roda(); };
    try {
      const u = new URL('./operario.js', import.meta.url).href; w = this.w = new Worker(via ? URL.createObjectURL(new Blob([`import ${JSON.stringify(u)};`], { type: 'text/javascript' })) : u, { type: 'module', name: 'som' }); this.vivo = performance.now(); w.onerror = e => { e.preventDefault?.(); cai(); }; w.onmessageerror = cai; w.onmessage = e => { const x = e.data; this.vivo = performance.now(); if (x.n) this.chega(x); };
      this.guarda = setInterval(() => { if (this.pedidas.size <= this.banco.m.size) this.vivo = performance.now(); else if (performance.now() - this.vivo > 6000) cai(); }, 1000); if (via) { const N = [...this.pedidas].filter(n => !this.banco.m.has(n)); if (N.length) w.postMessage({ faz: N }); }
    } catch { cai(); }
  }
  // Nomes a fabricar; ja = passa à frente dos outros
  pede(L, ja) { const N = []; for (const n of L) { if (this.banco.m.has(n) || (!R[n] && !E[n])) continue; if (this.pedidas.has(n) && !ja) continue; this.pedidas.add(n); N.push(n); } if (!N.length) return; if (this.modo === 'operario') this.w?.postMessage({ faz: N, ja }); else { if (ja) { this.fila = this.fila.filter(n => !N.includes(n)); this.fila.unshift(...N); } else this.fila.push(...N); this.roda(); } }
  // Promessa que se cumpre quando todas estiverem prontas
  quando(L, ja = true) { if (this.banco.tem(L)) return Promise.resolve(); this.pede(L, ja); return new Promise(ok => this.espera.push([L, ok])); }
  chega(x) { if (x.erro) { console.error('amostra', x.n, x.erro); return; } if (this.banco.m.has(x.n)) return; this.banco.poe(x.n, x); this.espera = this.espera.filter(([L, ok]) => { if (!this.banco.tem(L)) return true; ok(); return false; }); }
  // Sem operário: uma receita por vez, com descanso entre elas
  roda() { if (this.anda || !this.fila.length) return; this.anda = 1; const p = () => { const n = this.fila.shift(); if (!n) { this.anda = 0; return; } if (!this.banco.m.has(n)) { const t = performance.now(); try { this.chega({ n, ...faz(n, R[n] ? R : E) }); } catch (e) { console.error('amostra', n, e); } const d = performance.now() - t; this.ms = Math.max(this.ms, d); this.folga = Math.max(30, d * 2.5); } setTimeout(p, this.folga); }; setTimeout(p, 30); }
}
