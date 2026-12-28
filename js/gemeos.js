// O three.js guarda um programa por material. Quando o mesmo material serve malhas de naturezas diferentes (parada, repetida,
// repetida com cor própria, com ossos), refaz as contas do programa a cada troca: eram umas quinze vezes por quadro, quase todas
// por causa do material da sombra, que é um só para tudo. Aqui cada natureza tem o seu gémeo, e é a própria malha que o escolhe.
import * as THREE from 'three';

const I = THREE.InstancedMesh.prototype, P = THREE.SkinnedMesh.prototype, S = [0, 1, 2].map(() => new THREE.MeshDepthMaterial());
// Folhas recortadas e afins: o three.js já lhes faz uma cópia própria, não se mexe
const proprio = m => !m || Array.isArray(m) || m.alphaToCoverage || (m.alphaTest > 0 && (m.map || m.alphaMap)) || (m.displacementMap && m.displacementScale !== 0);
const sombra = (p, qual) => Object.defineProperty(p, 'customDepthMaterial', { configurable: true, get() { return this._som !== undefined ? this._som : proprio(this.material) ? undefined : qual(this); }, set(v) { this._som = v; } });
sombra(I, o => S[o.instanceColor ? 1 : 0]); sombra(P, () => S[2]);
// Um material com gémeos (ver materials.js): a malha repetida usa o dela
Object.defineProperty(I, 'material', { configurable: true, get() { const G = this._mat?.gemeos; return G ? G[this.instanceColor ? 1 : 0] : this._mat; }, set(m) { this._mat = m; } });
export const comGemeos = faz => { const m = faz(); m.gemeos = [faz(), faz()]; return m; };
