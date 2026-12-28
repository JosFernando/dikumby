// Oficina: um caderno de encomendas. Quem as faz é um operário noutro fio; se o navegador não o deixar trabalhar, fazem-se aqui mesmo,
// aos bocados entre dois fotogramas (adianta). A mais urgente vai sempre à frente: a que tem o prazo mais pequeno.
const MAOS = 2; // encomendas entregues ao mesmo tempo: uma a ser feita e a seguinte já à espera
export class Oficina {
  // nome e url: o operário (um módulo que não usa o three, porque o mapa de nomes da página não chega lá). abre(w): o que se lhe entrega à
  // chegada. ordem(o): o que se lhe diz de cada encomenda. faz(o): o mesmo trabalho aqui, por passos. pronta(o, q): chegou feita. tem(k): já existe
  constructor(feitio) { Object.assign(this, feitio); this.fila = new Map(); this.w = null; this.modo = ''; this.maos = 0; this.vivo = 0; }
  // via 0: o ficheiro directamente; via 1: por um embrulho, para as páginas fechadas numa caixa que recusam a primeira; depois disso, em casa
  liga(via = 0) {
    this.modo = 'fio'; this.maos = 0; let w = null, morto = false; const cai = () => { if (morto) return; morto = true; clearInterval(this.guarda); try { w?.terminate(); } catch { /* já não existe */ } this.w = null; for (const o of this.fila.values()) o.fora = false; if (via) this.modo = 'casa'; else this.liga(1); };
    if (typeof Worker === 'undefined') { this.modo = 'casa'; return; }
    try {
      const u = this.url; w = this.w = new Worker(via ? URL.createObjectURL(new Blob([`import ${JSON.stringify(u)};`], { type: 'text/javascript' })) : u, { type: 'module', name: this.nome }); this.vivo = performance.now(); w.onerror = e => { e.preventDefault?.(); cai(); }; w.onmessageerror = cai;
      w.onmessage = e => { if (morto) return; const x = e.data; this.vivo = performance.now(); if (!x.k) return; this.maos = Math.max(0, this.maos - 1); const o = this.fila.get(x.k); if (x.erro) { console.error(this.nome, x.k, x.erro); if (o) { o.fora = false; o.casa = true; } } else if (o) { this.fila.delete(x.k); if (!this.tem(x.k)) this.pronta(o, x.q); } this.manda(); };
      let tic = performance.now(); this.guarda = setInterval(() => { const a = performance.now(); /* se a própria página esteve parada, a culpa não é dele */ if (!this.maos || a - tic > 4000) this.vivo = a; else if (a - this.vivo > 9000) cai(); tic = a; }, 1500); this.abre?.(w); this.manda();
    } catch { cai(); }
  }
  // Uma encomenda: k é o nome dela, o o que faz falta para a fazer. Pedir outra vez só pode torná-la mais urgente
  pede(k, o, prazo) { const a = this.fila.get(k); if (a) { if (prazo < a.prazo) a.prazo = prazo; return; } this.fila.set(k, { ...o, k, prazo, fora: false, casa: false, it: null }); if (!this.modo) this.liga(); else if (this.w) this.manda(); }
  manda() { while (this.w && this.maos < MAOS) { let q = null; for (const o of this.fila.values()) if (!o.fora && !o.casa && (!q || o.prazo < q.prazo)) q = o; if (!q) return; q.fora = true; this.maos++; this.w.postMessage({ k: q.k, ...this.ordem(q) }); } }
  // Já, custe o que custar (só para o que tem mesmo de aparecer agora)
  ja(k, o) { const a = this.fila.get(k), it = a?.it || this.faz(o); this.fila.delete(k); for (;;) { const r = it.next(); if (r.done) return r.value; } }
  // O que se faz aqui durante ms. Sem «ate»: tudo, se não há operário, ou só o que ele não soube fazer. Com «ate»: o que tem um prazo
  // até esse e ainda ninguém começou
  adianta(ms, ate) {
    if (!this.fila.size) return; const t = performance.now(); for (;;) {
      let q = null; for (const o of this.fila.values()) if ((ate === undefined ? !this.w || o.casa : o.prazo <= ate && !o.fora) && (!q || o.prazo < q.prazo)) q = o; if (!q) return;
      q.it ||= this.faz(q); const r = q.it.next(); if (r.done) { this.fila.delete(q.k); this.pronta(q, r.value); } if (performance.now() - t > ms) return;
    }
  }
}
