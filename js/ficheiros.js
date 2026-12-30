// Ficheiros do jogo (números e imagens). Numa rede fraca um pedido falha de vez em quando: tenta-se outra vez antes de desistir.
import * as THREE from 'three';

const pausa = ms => new Promise(r => setTimeout(r, ms));
async function insiste(f, vezes) { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k >= vezes) throw e; /* sem rede, espera-se por ela em vez de gastar as tentativas */ if (globalThis.navigator?.onLine === false) { k--; await pausa(2500); } else await pausa(500 * 2 ** k); } }
// Na internet quem abre a página já está a trazer os maiores (online/carregador.js): espera-se por esses em vez de os pedir outra vez
const vem = async u => { const M = globalThis.__vem, p = M?.get(u); if (!p) return null; M.delete(u); try { return await p; } catch { return null; } };
// como: 'arrayBuffer', 'json' ou 'text'
export const ficheiro = (u, como = 'arrayBuffer', vezes = 4) => insiste(async () => { const v = await vem(u); if (v) return como === 'arrayBuffer' ? v : como === 'json' ? JSON.parse(new TextDecoder().decode(v)) : new TextDecoder().decode(v); /* um pedido pendurado não dá erro: ao fim de quarenta segundos larga-se e pede-se outra vez */ const r = await fetch(u, globalThis.AbortSignal?.timeout ? { signal: AbortSignal.timeout(40000) } : undefined); if (!r.ok) throw new Error(`Falta o ficheiro ${u} (${r.status})`); return r[como](); }, vezes);
// Uma imagem já descodificada, para não prender o jogo quando for para a placa
export const imagem = (u, vezes = 4) => insiste(async () => { let i; const v = await vem(u), o = v && URL.createObjectURL(new Blob([v], { type: 'image/webp' })); try { i = await new THREE.ImageLoader().loadAsync(o || u); } catch { throw new Error(`Falta a imagem ${u}`); } try { await i.decode?.(); } catch { /* descodifica-se ao usar */ } if (o) URL.revokeObjectURL(o); return i; }, vezes);
// Uma folha grande (a roupa e a cara de uma pessoa) já aberta por inteiro noutro fio: ir para a placa é só copiar. A partir de uma imagem comum o
// Chrome volta a abri-la nessa altura e prende o jogo quarenta milésimos ou mais. Nem todos os navegadores sabem virar a folha ao abri-la: experimenta-se antes
const VIRADA = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let sabe = null;
const sabeVirar = () => sabe ||= (async () => { try { const d = new ImageData(1, 2); d.data.set([255, 0, 0, 255, 0, 0, 255, 255]); const b = await createImageBitmap(d, VIRADA), c = document.createElement('canvas'); c.width = 1; c.height = 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); return x.getImageData(0, 0, 1, 1).data[2] > 200; } catch { return false; } })();
// mini: fica também uma cópia pequena na memória (para se lerem as cores); a grande larga-se depois de estar na placa
export async function folha(u, { srgb = false, aniso = 2, mini = 0 } = {}) {
  let t; if (await sabeVirar()) { const b = new Blob([await ficheiro(u)], { type: 'image/webp' }); try { const im = await createImageBitmap(b, VIRADA); t = new THREE.Texture(im); t.flipY = false; if (mini) t.userData.mini = await createImageBitmap(im, { resizeWidth: mini, resizeHeight: mini, resizeQuality: 'medium' }); t.onUpdate = () => { t.onUpdate = null; im.close(); }; } catch { t = null; } }
  t ||= new THREE.Texture(await imagem(u)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
// Nos telemóveis as folhas vêm com metade do lado (assets/m): chega para o ecrã e gasta a quarta parte da memória da placa
export const leve = Q => !!Q.px && Q.px < 0.9e6;
// Folha que não volta a mudar: depois de estar na placa gráfica larga-se a cópia da memória
export const soNaPlaca = t => { t.onUpdate = () => { t.onUpdate = null; const c = t.image; if (c?.getContext) c.width = c.height = 1; else if (c?.data) c.data = null; }; return t; };
