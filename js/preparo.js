// Nada de novo prende a imagem a meio do jogo. A primeira vez que aparece um material de feitio desconhecido (uma lâmpada, a linha-guia de uma corrida,
// o arco da partida), a placa gráfica tem de fazer um programa para ele: num portátil é um segundo inteiro com tudo parado. Aqui isso faz-se por trás:
// a coisa fica por desenhar enquanto o programa não está pronto e aparece um instante depois, com a imagem sempre a andar.
//  · Os feitios que já se desenharam (no menu ou antes) passam logo; os outros esperam na fila, dois a dois (um a um nos telemóveis).
//  · As folhas grandes que ainda não estão na placa (a roupa de quem aparece) vão uma por imagem, antes de quem as usa se desenhar.
//  · O three.js não se toca: embrulha-se por fora a função que desenha cada coisa. Nunca se pede um programa a meio de um desenho.
//  · Sem a extensão que diz quando um programa está pronto não há maneira de esperar por ele: fica tudo como era.
const FOLHAS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'envMap', 'lightMap', 'bumpMap', 'displacementMap', 'specularMap', 'gradientMap'];
const resumo = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) | 0; return h; };
// O que muda de coisa para coisa com o mesmo material
function marca(o, ge, m) { const A = ge.attributes, c = A.color; return (o.isInstancedMesh ? 1 : 0) | (o.instanceColor ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.receiveShadow ? 8 : 0) | m.side << 4 | (c ? 64 : 0) | (c && c.itemSize === 4 ? 128 : 0) | (A.tangent ? 256 : 0) | (ge.morphAttributes.position ? 512 : 0) | (m.fog ? 1024 : 0) | (m.transparent ? 2048 : 0) | (m.alphaTest > 0 ? 4096 : 0) | (m.map ? 8192 : 0) | (m.vertexColors ? 16384 : 0) | (o.isPoints ? 32768 : o.isLine ? 65536 : 0); }
function nome(m, b) { let k = ''; try { k = m.customProgramCacheKey?.() || ''; } catch { /* sem nome próprio */ } if (m.isShaderMaterial) k += resumo(m.vertexShader) + '/' + resumo(m.fragmentShader); return [m.type, k, FOLHAS.map(f => m[f] ? 1 : 0).join(''), m.flatShading ? 1 : 0, m.defines ? JSON.stringify(m.defines) : '', m.toneMapped ? 1 : 0, b].join('|'); }

export class Preparo {
  constructor(r, cena, camera, aJogar) {
    Object.assign(this, { r, cena, camera, aJogar, sei: new Set(), de: new WeakMap(), fila: new Map(), vem: [], folhas: new Set(), feitos: 0 });
    const gl = r.getContext(); this.pode = !!gl.getExtension('KHR_parallel_shader_compile'); if (!this.pode) return; this.juntos = /Android|iPhone|iPad|Mobile/.test(globalThis.navigator?.userAgent || '') ? 1 : 2;
    const desenha = r.renderBufferDirect.bind(r); r.renderBufferDirect = (cam, sc, ge, m, o, gr) => { r.saltou = null; if (sc !== cena || this.pronto(m, o, ge)) desenha(cam, sc, ge, m, o, gr); else r.saltou = o; /* quem acrescenta desenho a seguir (pedacos.js) tem de saber que este não se fez */ };
  }
  // Este material, nesta coisa, já se pode desenhar? Só a primeira vez é que custa a responder
  pronto(m, o, ge) {
    /* já se viu há pouco que esta coisa pode: volta-se a ver uma imagem em cada oito */ const v = o.visto_; if (v && v.m === m && v.ge === ge && v.n-- > 0) return true; const sim = this.pode_(m, o, ge); if (sim) { if (v) { v.m = m; v.ge = ge; v.n = 8; } else o.visto_ = { m, ge, n: (o.id & 7) + 1 }; } return sim;
  }
  pode_(m, o, ge) {
    const b = marca(o, ge, m); let D = this.de.get(m); if (D?.has(b)) return true; if (!this.aJogar()) { if (!D) this.de.set(m, D = new Set()); this.sei.add(nome(m, b)); D.add(b); return true; }
    if (!D) { if (this.faltam(m)) return false; this.de.set(m, D = new Set()); } const k = nome(m, b);
    if (this.sei.has(k)) { D.add(b); return true; }
    if (!this.fila.has(k)) { const q = { k, m, o, ge, alvo: this.r.getRenderTarget(), t: 0 }; this.fila.set(k, q); this.vem.push(q); } return false;
  }
  // Folhas grandes deste material que nunca foram para a placa: ficam na fila
  faltam(m) { let n = 0; for (const f of FOLHAS) { const t = m[f], i = t?.image; if (!i || t.version < 1 || t.isRenderTargetTexture || !((i.width || 0) * (i.height || 0) * (i.depth || 1) > 180000) || this.r.properties.get(t).__webglTexture) continue; this.folhas.add(t); n++; } return n; }
  // Um feitio que se sabe que vai fazer falta: fica feito antes de aparecer
  pede(o) { const m = o.material, ge = o.geometry; if (this.pode && ge) this.pronto(m, o, ge); }
  // Depois de cada imagem: começa os que esperam vez e vê quais já acabaram
  anda() {
    const { r } = this, agora = performance.now(); /* o three.js deita fora o programa quando a última coisa que o usava se vai embora, e fazê-lo outra vez prende a imagem: os que já existem ficam */ for (const p of r.info.programs) if (!p.fica) { p.fica = true; p.usedTimes++; } for (const t of this.folhas) { this.folhas.delete(t); if (!r.properties.get(t).__webglTexture) { r.initTexture(t); break; } } if (!this.fila.size) return; let n = 0;
    for (const q of this.fila.values()) if (q.t) { n++; const L = [...(r.properties.get(q.m).programs?.values() || [])]; if (L.every(p => p.isReady()) || agora - q.t > 9000) { for (const p of L) { p.getUniforms(); p.getAttributes(); } this.sei.add(q.k); this.fila.delete(q.k); this.feitos++; n--; break; /* um por imagem */ } }
    while (this.vem.length && n < this.juntos) { const q = this.vem.shift(), { o, m } = q, filhos = o.children, mat = o.material, antes = r.getRenderTarget(); n++; q.t = agora; o.children = []; o.material = m; try { r.setRenderTarget(q.alvo); r.compile(o, this.camera, this.cena); } catch (e) { console.error(e); q.t = -1e9; } finally { o.children = filhos; o.material = mat; r.setRenderTarget(antes); } if (performance.now() - agora > 5) break; }
  }
}
