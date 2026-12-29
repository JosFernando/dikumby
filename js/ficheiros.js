// Ficheiros do jogo (números e imagens). Numa rede fraca um pedido falha de vez em quando: tenta-se outra vez antes de desistir.
import * as THREE from 'three';

const pausa = ms => new Promise(r => setTimeout(r, ms));
async function insiste(f, vezes) { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k >= vezes) throw e; await pausa(500 * 2 ** k); } }
// Na internet quem abre a página já está a trazer os maiores (online/carregador.js): espera-se por esses em vez de os pedir outra vez
const vem = async u => { const M = globalThis.__vem, p = M?.get(u); if (!p) return null; M.delete(u); try { return await p; } catch { return null; } };
// como: 'arrayBuffer', 'json' ou 'text'
export const ficheiro = (u, como = 'arrayBuffer', vezes = 4) => insiste(async () => { const v = await vem(u); if (v) return como === 'arrayBuffer' ? v : como === 'json' ? JSON.parse(new TextDecoder().decode(v)) : new TextDecoder().decode(v); const r = await fetch(u); if (!r.ok) throw new Error(`Falta o ficheiro ${u} (${r.status})`); return r[como](); }, vezes);
// Uma imagem já descodificada, para não prender o jogo quando for para a placa
export const imagem = (u, vezes = 4) => insiste(async () => { let i; const v = await vem(u), o = v && URL.createObjectURL(new Blob([v], { type: 'image/webp' })); try { i = await new THREE.ImageLoader().loadAsync(o || u); } catch { throw new Error(`Falta a imagem ${u}`); } try { await i.decode?.(); } catch { /* descodifica-se ao usar */ } if (o) URL.revokeObjectURL(o); return i; }, vezes);
// Nos telemóveis as folhas vêm com metade do lado (assets/m): chega para o ecrã e gasta a quarta parte da memória da placa
export const leve = Q => !!Q.px && Q.px < 0.9e6;
// Folha que não volta a mudar: depois de estar na placa gráfica larga-se a cópia da memória
export const soNaPlaca = t => { t.onUpdate = () => { t.onUpdate = null; const c = t.image; if (c?.getContext) c.width = c.height = 1; else if (c?.data) c.data = null; }; return t; };
