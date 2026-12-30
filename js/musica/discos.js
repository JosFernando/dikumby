// Músicas gravadas do jogo (ficheiros de assets/musicas). Cada uma vem da internet uma só vez, inteira, e só quando é precisa.
// Um género que tenha músicas gravadas deixa de tocar as compostas em código (faixas.js).
import { ficheiro } from '../ficheiros.js';
import { TEL } from '../versao.js';
import { LISTA } from './lista_discos.js';
export const DISCOS = LISTA.map(d => ({ artista: '', off: 0, ganho: 0.5, ...d, disco: true }));
export const disco = id => DISCOS.find(d => d.id === id);
// Banda sonora de um momento do jogo
export const cena = uso => DISCOS.filter(d => d.uso === uso);
// É um ficheiro (do jogo ou do jogador), e não uma faixa composta em código?
export const gravada = f => !!(f && (f.minha || f.disco));

const agora = () => performance.now(), GUARDA = TEL ? 3 : 6;
export const estante = {
  m: new Map(), vem: new Map(), veio: -1e9, gasto: 0,
  tem(f) { return this.m.has(f.id); },
  // Uma coluna na rua não gasta os dados de quem passa: no telemóvel, uma música nova de cada vez e com muito tempo entre elas
  rua(f) { return this.m.has(f.id) || this.vem.has(f.id) || !globalThis.navigator?.connection?.saveData && agora() - this.veio > (TEL ? 180e3 : 20e3); },
  async blob(f) {
    const b = this.m.get(f.id); if (b) { this.m.delete(f.id); this.m.set(f.id, b); return b; } let p = this.vem.get(f.id); if (p) return p;
    this.veio = agora(); p = (async () => { try { const d = await ficheiro(f.som, 'arrayBuffer', 2), b = new Blob([d], { type: /\.m4a$/.test(f.som) ? 'audio/mp4' : 'audio/mpeg' }); this.gasto += d.byteLength; this.m.set(f.id, b); while (this.m.size > GUARDA) this.m.delete(this.m.keys().next().value); return b; } catch { return null; } finally { this.vem.delete(f.id); } })(); this.vem.set(f.id, p); return p;
  },
};
