// Os sons gravados do jogo: três pacotes (lista_sons.js), cada um pedido uma só vez e só quando faz falta. De cada som guarda-se a
// amostra já aberta e no volume certo. Sem o pacote o jogo segue calado, sem um erro por cada som.
import { ficheiro } from '../ficheiros.js';
import { SONS, PACOTES } from './lista_sons.js';
// Quantas versões há de cada som (s_alc1, s_alc2… são quatro passos no alcatrão)
export const VERSOES = {}; for (const n in SONS) { const m = /^(.*\D)(\d)$/.exec(n); if (m && !SONS[m[1]]) VERSOES[m[1]] = Math.max(VERSOES[m[1]] || 0, +m[2]); }
// Quem tirou o jogo do GitHub não traz as gravações na pasta: vêm da página do jogo, se houver internet
const LONGE = 'https://dikumby.vercel.app/m/'; let semPasta = false;
export async function gravado(u, vezes = 3) {
  const fora = LONGE + u.split('/').pop(), local = !u.startsWith('/m/'); if (local && semPasta) return ficheiro(fora, 'arrayBuffer', 1);
  try { return await ficheiro(u, 'arrayBuffer', local ? 0 : vezes); } catch (e) { if (!local) throw e; const d = await ficheiro(fora, 'arrayBuffer', 1); semPasta = true; return d; }
}
export class Banco {
  constructor() { this.m = new Map(); this.bytes = 0; }
  poe(nome, b, l) { this.m.set(nome, { b, l }); this.bytes += b.length * 4 * b.numberOfChannels; }
  tem(L) { for (const n of L) if (!this.m.has(n)) return false; return true; }
}
const OFF = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
export class Sons {
  constructor(banco) { this.banco = banco; this.pac = new Map(); this.fila = []; this.pedidos = new Set(); this.espera = []; this.a = 0; this.K = {}; }
  // Nomes que vão ser precisos; ja = passam à frente dos outros
  pede(L, ja) {
    if (!OFF) return; const N = []; for (const n of L) { if (!SONS[n] || this.banco.m.has(n)) continue; if (this.pedidos.has(n)) { if (!ja) continue; const i = this.fila.indexOf(n); if (i < 0) continue; this.fila.splice(i, 1); } this.pedidos.add(n); N.push(n); }
    if (!N.length) return; if (ja) this.fila.unshift(...N); else this.fila.push(...N); this.anda();
  }
  quando(L, ja = true) { if (this.banco.tem(L)) return Promise.resolve(); this.pede(L, ja); return new Promise(ok => this.espera.push([L, ok])); }
  // Traz um pacote para o ter à mão, sem abrir nada
  traz(p) { let q = this.pac.get(p); if (!q) { q = gravado(PACOTES[p]).catch(() => { /* sem rede ou sem ficheiro: volta-se a tentar daqui a um minuto */ setTimeout(() => this.pac.delete(p), 6e4); return null; }); this.pac.set(p, q); } return q; }
  anda() { while (this.a < 3 && this.fila.length) { const n = this.fila.shift(); this.a++; this.abre(n).catch(e => { if (!this.disse) { this.disse = 1; console.error('som', n, e); } }).finally(() => { this.a--; this.pedidos.delete(n); this.anda(); }); } }
  async abre(n) {
    const [p, de, tam, ganho, khz, l0, l1] = SONS[n], d = await this.traz(p); if (!d) return; const sr = khz * 1000, C = this.K[sr] ||= new OFF(1, 1, sr); let b = await C.decodeAudioData(d.slice(de, de + tam)); const a = b.getChannelData(0), N = a.length; let i0 = 0, i1 = N;
    // o mp3 acrescenta uns milésimos de silêncio no princípio, e cada navegador corta-os à sua maneira: corta-se aqui, para o som sair na hora
    if (l0 === undefined) { let m = 0; for (let i = 0; i < N; i++) { const x = a[i] < 0 ? -a[i] : a[i]; if (x > m) m = x; } const u = m * 0.02, f = m * 0.0025; while (i0 < N && Math.abs(a[i0]) < u) i0++; i0 = Math.max(0, i0 - Math.round(sr * 0.002)); while (i1 > i0 + 64 && Math.abs(a[i1 - 1]) < f) i1--; }
    const r = new Float32Array(i1 - i0), s = l0 === undefined ? Math.round(sr * 0.0015) : 0; for (let i = i0, j = 0; i < i1; i++, j++) r[j] = a[i] * ganho * (j < s ? j / s : 1); b = new AudioBuffer({ length: r.length, numberOfChannels: 1, sampleRate: b.sampleRate }); b.copyToChannel(r, 0); this.banco.poe(n, b, l0 === undefined ? undefined : [l0, l1]);
    this.espera = this.espera.filter(([L, ok]) => { if (!this.banco.tem(L)) return true; ok(); return false; });
  }
}
