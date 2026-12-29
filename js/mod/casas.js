// Casas onde se mora: os micheiros que as mostram, a renda e a compra, e a vida lá dentro (dormir, cozinhar, ver televisão,
// mobilar, pintar, guardar kumbu e carros). As plantas, os móveis e as vistas das janelas estão em js/casas/.
import * as THREE from 'three';
import { PLANTAS, TINTAS } from '../casas/plantas.js';
import { vista, luzJanela, emissao } from '../casas/vistas.js';
import { Guia, Olho } from '../gente/guia.js';
import { POSE } from '../gente/poses.js';
import { naCama } from '../gente/assento.js';
import { levantado } from '../gente/deitado.js';
import { ALTO } from '../interior.js';
import { G as FG } from '../physics.js';
import { SPECS } from '../carros/modelos.js';
import { nomeDe } from '../marcas.js';
import { Arruma, eCasa, doses, custoDoses, gasta, tira1, limpaDesp, limpaBancada } from '../casas/compras.js';
import { clamp, damp, lerp, smooth, fmtKz } from '../util.js';

const { PI, sin, cos, hypot, round, max, min, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SEMANA = 168, PRAZO = 48;
// Onde o micheiro espera durante a visita, para não tapar a passagem
const ESPERA = { quarto: [0.62, 2.5], t1: [-3.6, 3.5], t3: [-0.95, 0.95], cobertura: [3.4, 4.5] };
const pick = L => L[floor(Math.random() * L.length)], cem = v => max(50, round(v / 50) * 50), num = (x, a, b, d) => Number.isFinite(x) ? clamp(x, a, b) : d;
const CHAVES = ['cama', 'sofa', 'tv', 'som', 'fresco', 'cozinha', 'deco'];
// base: os móveis que já lá estão, pela ordem de CHAVES. luz: de quantos em quantos minutos pode faltar a luz (0 = há gerador)
export const LISTA = {
  rangel: { nome: 'Quarto no Rangel', curto: 'Rangel', planta: 'quarto', renda: 900, preco: 16000, garagem: 0, luz: 5, base: [0, 0, 0, 0, 0, 0, 0], quem: 'micas', txt: 'Um quarto no quintal da mamã Fina. Banho de balde e galo às cinco.' },
  prenda: { nome: 'T1 no Prenda', curto: 'Prenda', planta: 't1', renda: 2200, preco: 48000, garagem: 1, luz: 9, base: [1, 0, 0, 0, 0, 1, 0], quem: 'tino', txt: 'Sala, quarto e lugar para um carro. A água sobe quando quer.' },
  kilamba: { nome: 'T3 no Kilamba', curto: 'Kilamba', planta: 't3', renda: 4800, preco: 120000, garagem: 2, luz: 0, base: [1, 1, 1, 0, 1, 1, 0], quem: 'zeferino', txt: 'Três quartos, cozinha à parte e lugar para dois carros.' },
  marginal: { nome: 'Cobertura na Marginal', curto: 'Marginal', planta: 'cobertura', renda: 12000, preco: 350000, garagem: 3, luz: 0, base: [2, 2, 1, 1, 2, 2, 1], quem: 'yara', txt: 'O último andar, com a baía na janela, bar e garagem para três carros.' },
  // O quarto no quintal do Sô Adão, perto da banda de cada um: só se arrenda, e só aparece depois do primeiro capítulo (js/trilhos/banda.js)
  banda: { nome: 'Quarto no quintal', curto: 'Quintal', planta: 'quarto', renda: 600, preco: 0, garagem: 0, luz: 7, base: [0, 0, 0, 0, 0, 0, 0], quem: 'adao', solta: 1, txt: 'Um quarto no quintal do Sô Adão. Pequeno, mas a chave é tua.' },
  // A que se faz com as próprias mãos (js/mod/lote.js): só existe depois de receber a chave, no terreno onde foi construída
  propria: { nome: 'A casa que fizeste', curto: 'Casa própria', planta: 't1', renda: 2600, preco: 44000, garagem: 1, luz: 9, base: [0, 0, 0, 0, 0, 0, 0], quem: 'micas', propria: 1, vista: 'bairro', txt: 'Sala, quarto, cozinha e quintal. Cada bloco passou pelas tuas mãos.' },
};
const MOVEIS = {
  cama: ['Cama', ['Colchão no chão', 'Cama de casal', 'Cama king com cabeceira'], [0, 6000, 28000]], sofa: ['Sofá', ['Duas cadeiras de plástico', 'Sofá e mesa de centro', 'Sofá de canto'], [0, 5500, 32000]],
  tv: ['Televisão', ['Rádio de pilhas em cima da grade', 'Televisor', 'Ecrã gigante'], [0, 9000, 45000]], som: ['Música', ['Nada', 'Aparelhagem pequena', 'Colunas de festa'], [0, 4500, 26000]],
  fresco: ['Fresco', ['A janela aberta', 'Ventoinha', 'Ar condicionado'], [0, 3500, 24000]], cozinha: ['Cozinha', ['Fogareiro e bacia', 'Fogão e frigorífico', 'Cozinha por medida'], [0, 12000, 60000]], deco: ['Decoração', ['Paredes nuas', 'Tapete, quadros e plantas', 'Casa de revista'], [0, 4000, 22000]],
};
// Num quarto só não cabe o melhor de tudo
const TETO = { quarto: { cama: 1, sofa: 1, tv: 1, som: 1, cozinha: 1 } }, teto = (id, k) => TETO[LISTA[id].planta]?.[k] ?? 2;
const PRATOS = [
  { nome: 'Matabicho', desc: 'Pão, ovo mexido e chá de caxinde', n: 0, kz: 150, vida: 30, folego: 30, h: 0.4 }, { nome: 'Feijão de óleo de palma', desc: 'Com farinha musseque e banana-pão', n: 0, kz: 300, vida: 60, folego: 45, h: 0.8 },
  { nome: 'Muzongué bem quente', desc: 'Caldo de peixe com batata-doce: levanta qualquer um', n: 0, kz: 450, vida: 75, folego: 60, h: 0.9 }, { nome: 'Calulu de peixe seco', desc: 'Com quiabo, jimboa e funge', n: 1, kz: 550, vida: 90, folego: 75, h: 1.1 },
  { nome: 'Funge com moamba de galinha', desc: 'Dendém, quiabo e gindungo', n: 1, kz: 650, vida: 100, folego: 90, h: 1.4 }, { nome: 'Mufete', desc: 'Cacusso na brasa, feijão, mandioca e banana-pão', n: 1, kz: 800, vida: 100, folego: 100, h: 1.2 }, { nome: 'Mesa farta', desc: 'Moamba, mufete, kizaca e bolo de ginguba: dá para a banda toda', n: 2, kz: 2500, vida: 100, folego: 180, h: 2.2 },
];
// Quem trata das casas. teima: até onde não desce; incha: quanto põe a mais no primeiro preço; calma: quantas vezes atura um regateio
const MICH = {
  micas: { nome: 'Dona Micas das Chaves', curto: 'Dona Micas', look: 'kotab', teima: 0.8, incha: 1, calma: 3, pose: [POSE.conversa, POSE.telefona],
    ola: ['Chega para a sombra, que é de graça. Procuras cubico?', 'Este quarto é no quintal da mamã Fina, gente séria.'], volta: 'Voltaste! O quarto ainda está livre.', preco: 'O preço não é invenção minha:', desce: ['Está bem. Fazes-me lembrar o meu sobrinho.', 'Leva, mas não contes na rua.'], nao: ['Aiué! Com isso nem a casota do cão.', 'Assim eu não janto. Sobe lá isso.'], chega: 'É esse preço, e não se fala mais.', fecho: 'Aqui tens a chave. A torneira do quintal fecha às dez.', adeus: 'Vai pensar, vai. Mas pensa depressa.',
    ve: { cama: 'O colchão é novo. Novo para ti.', cozinha: 'Fogareiro pronto. O cheiro da moamba da vizinha é grátis.', banho: 'Banho é de balde, atrás da cortina.', janela: 'Daqui vês o beco todo. Melhor que televisão.' } },
  tino: { nome: 'Tino Comissão', curto: 'Tino', look: 'jov7', teima: 0.72, incha: 1.3, calma: 4, pose: [POSE.telefona, POSE.acena],
    ola: ['Chefia! Só hoje já me ligaram três por este T1.', 'Sala, quarto, cozinha e casa de banho. É pegar e morar.'], volta: 'Eu sabia! Quem vê este T1 volta.', preco: 'Para ti é preço de amizade:', desce: ['Estás a matar-me, chefia. Mas fica.', 'Só porque gostei de ti. Fechado.'], nao: ['Isso é preço de garagem, chefia!', 'Já perdi dinheiro só de te ouvir.'], chega: 'Chegámos ao fundo do poço, chefia.', fecho: 'Toma a chave! Se a água não subir, liga-me. Se eu não atender, espera.', adeus: 'Sem pressão. Mas às cinco vem um casal ver isto.',
    ve: { cama: 'Suíte presidencial, chefia. Cama incluída!', cozinha: 'Cozinha equipada. Com espaço.', banho: 'Casa de banho de hotel. A água vem… confia.', janela: 'Vista para o mar! Está atrás daqueles prédios.', sofa: 'Nesta sala cabe um casamento.' } },
  zeferino: { nome: 'Kota Zeferino', curto: 'O Kota Zeferino', look: 'kotaj', teima: 0.88, incha: 1, calma: 2, pose: [POSE.le, POSE.bengala],
    ola: ['Zeferino, às ordens. Trinta anos a tratar de casas.', 'Papéis limpos, água todos os dias e lugar para dois carros.'], volta: 'Boas. Guardei-te a casa.', preco: 'O preço é o que está escrito:', desce: ['Aceito. Quem conversa com respeito merece.', 'Muito bem. Fica por aí e ficamos amigos.'], nao: ['Com esse valor não assino, com franqueza.', 'Menos do que isso é ofender o betão.'], chega: 'Já desci o que tinha a descer.', fecho: 'Aqui tens as chaves e o contrato. Guarda-o bem.', adeus: 'Sem pressa. Dorme sobre o assunto.',
    ve: { cama: 'Quarto virado a nascente. Acorda-se com o sol.', cozinha: 'Cozinha à parte: o cheiro do peixe fica lá.', banho: 'Abre a torneira à vontade. Aqui há água.', janela: 'Passeio largo e rua calma. É isto.', sofa: 'A sala leva a família toda ao domingo.' } },
  yara: { nome: 'Yara Panorama', curto: 'A Yara', look: 'func5', teima: 0.85, incha: 1.1, calma: 3, pose: [POSE.telefona, POSE.mostra],
    ola: ['Muito boa tarde. Esta cobertura não se mostra a todos.', 'A baía de ponta a ponta e gerador próprio. Quer subir?'], volta: 'Que bom ver quem volta. O elevador espera.', preco: 'Para um último andar na Marginal, é isto:', desce: ['O proprietário vai chorar, mas aceito.', 'Combinado. Ponho no contrato.'], nao: ['Por esse valor, só a varanda.', 'Só a vista vale mais do que isso.'], chega: 'É a última palavra do proprietário.', fecho: 'As chaves, o comando da garagem e o código do elevador.', adeus: 'Fico cá em baixo. A baía não foge.',
    ve: { cama: 'Daqui vêem-se os navios a entrar no porto.', cozinha: 'Ilha, forno e pedra clara. É só convidar gente.', banho: 'Casa de banho privativa, com espelho de parede.', janela: 'A Marginal, a Ilha, a Fortaleza. Tudo da sala.', sofa: 'O salão pede festa. É só escolher a música.' } },
  adao: { nome: 'Sô Adão', curto: 'O Sô Adão', look: 'kotal', teima: 0.85, incha: 1.1, calma: 2, pose: [POSE.conversa, POSE.trabalha],
    ola: ['Procuras quarto? Tenho um livre, e o muro já não cai.', 'Só arrendo. Vender, só em sonhos.'], volta: 'Outra vez por aqui? O quarto está livre.', preco: 'A renda é ao sábado e não ao domingo:', desce: ['Está bem. Mas varres o quintal.', 'Fica assim. E baixas o rádio às dez.'], nao: ['Com isso nem a porta te arrendo.', 'Aka! O cimento já custa mais.'], chega: 'Já desci o que havia a descer.', fecho: 'Toma a chave. Se a perderes, dormes no banco.', adeus: 'O banco do quintal é de graça. O quarto não.',
    ve: { cama: 'O colchão é teu. As pulgas foram com o outro.', cozinha: 'Fogareiro ali. E abre a janela, se faz favor.', banho: 'O tambor é de todos. Quem gasta enche.', janela: 'Vê-se o quintal todo. Eu também te vejo.' } },
};
const SONHOS = ['Sonhei que o Dom Falcato me pedia dinheiro.', 'Dormi que nem pedra. Bom dia, Luanda!', 'Hoje o dia é meu.', 'Cama própria… até o sono é outro.', 'O sol nasceu e ainda ninguém me ligou. Milagre!', 'Kota sono, obrigado pela visita.'];

export function constroi(c) {
  c.casas = {}; const P = {
    rangel: [{ perto: [868, -334], kind: 'bairro', larg: 4, alt: 2.7, max: 140 }, { porta: '#3f6f9c', aro: '#efe6d0' }], prenda: [{ perto: [336, 566], kind: 'prenda', larg: 6, alt: 5, max: 160 }, { porta: '#5b3a22', aro: '#cfc6b6', letreiro: 'BLOCO 7', fundo: '#5b4a3a', larg: 1.5 }],
    kilamba: [{ perto: [1426, 700], kind: 'kilamba', larg: 5, alt: 3, max: 160 }, { porta: '#2f4a5f', aro: '#e4e0d6', letreiro: 'EDIFÍCIO K 12', fundo: '#2f4a5f', larg: 1.5 }], marginal: [{ perto: [-325, 38], kind: 'front', bairro: 'baixa', larg: 8, alt: 6, max: 200 }, { porta: '#1c2126', aro: '#c9b06a', letreiro: 'EDIFÍCIO BAÍA CLARA', fundo: '#1c2126', cor: '#f2dfa8', larg: 1.9, toldo: '#1c2126' }],
  };
  for (const id in P) { const f = c.fachada(P[id][0]); if (!f) { console.warn('casas: sem parede para ' + id); continue; } c.portaria(f, P[id][1]); c.casas[id] = { ...f.frente, nx: f.nx, nz: f.nz, px: f.x, pz: f.z }; c.livre?.push([f.frente.x + f.nx * 0.6, f.frente.z + f.nz * 0.6, 1.9]); }
}

export default class Casas {
  constructor(g) {
    this.g = g; const n = g.n, C = g.city.casas || {}; this.F = {}; this.o = {}; this.q = {}; this.c = { banda: this.nova('banda') }; this.h0 = null; this.t = 0; this.tt = 0; this.tj = 0; this.olho = new Olho(g); this.vis = null; this.luzT = 0; this.semLuz = 0;
    for (const id in LISTA) if (C[id]) { this.F[id] = C[id]; this.monta(id); }
    this.dicas(n); n.ouve('comeca', s => this.comeca(s)); n.ouve('saiu', id => { if (this.vis && id === 'casa:' + this.vis.id) this.vis = null; if (id.startsWith?.('casa:')) limpaBancada(this.sala(id.slice(5))); this.volta(); });
    n.app?.({ id: 'casas', nome: 'Cubico', letra: 'K', cor: '#2f8f6b', ordem: 40, abre: (c, h) => { for (const i of [...n.m.lote?.linhas() || [], ...this.linhas()]) c.append(n.linha(i, h)); } });
  }
  tem(id) { return !!this.c[id]?.t; }
  get minhas() { return Object.keys(this.c).filter(id => this.tem(id)); }
  // As que contam como casa própria: o quarto do Sô Adão é só para começar
  get proprias() { return this.minhas.filter(id => !LISTA[id].solta); }
  // O quarto do Sô Adão abre no quintal desta banda, na porta p (0, 1 ou 2)
  poeBanda(nome, p = 2) {
    const q = this.g.n.m.quintal?.Q[nome]; if (!q) return false; p = [0, 1, 2].includes(p) ? p : 2; const f = q.porta(p), c = this.c.banda, n = this.g.n; c.q = nome; c.p = p; if (this.F.banda) { Object.assign(this.F.banda, f); for (const l of n.lugares) if (/^(porta:casa|garagem|guardar):banda$/.test(l.id)) Object.assign(l, { x: f.x, z: f.z, y: f.y, yaw: f.yaw }); const m = this.g.marcas.get('casa:banda'); if (m) { m.x = f.x; m.z = f.z; } const s = this.sala('banda'); if (s) { Object.assign(s.def.porta, { x: f.x, z: f.z, y: f.y, yaw: f.yaw }); if (s.montada && n.dentro !== s) s.desmonta(); } } else { this.F.banda = { ...f }; this.monta('banda'); this.c.banda = c; } return true;
  }
  // A casa construída no terreno l abre na porta de lá (js/mod/lote.js)
  poePropria(l) {
    const t = this.g.n.m.lote?.T[l]; if (!t) return false; const f = t.porta, id = 'propria', n = this.g.n; if (this.F[id]) { Object.assign(this.F[id], f); for (const q of n.lugares) if (/^(porta:casa|garagem|guardar):propria$/.test(q.id)) Object.assign(q, { x: f.x, z: f.z, y: f.y, yaw: f.yaw }); const m = this.g.marcas.get('casa:' + id); if (m) { m.x = f.x; m.z = f.z; } } else { this.F[id] = { ...f }; this.monta(id); } this.c[id].l = l; return true;
  }
  // Terreno vendido: deixa de haver porta, garagem e marca no mapa
  despoe(id) { const n = this.g.n, s = this.sala(id); if (!this.F[id]) return; if (s?.montada && n.dentro !== s) s.desmonta(); for (const q of ['porta:casa:', 'garagem:', 'guardar:', 'casa:']) n.tira(q + id); this.g.marcas.delete('casa:' + id); delete this.F[id]; delete this.c[id]; }
  // De quantos em quantos minutos pode faltar a luz (a puxada do poste falha mais)
  luzDe(id) { return this.c[id]?.puxada ? 4 : LISTA[id].luz; }
  sala(id) { return this.g.n.salas.get('casa:' + id); }
  onde(id) { const s = this.g.n.dentro; return s && s.id === 'casa:' + id ? s : null; }
  get aqui() { const s = this.g.n.dentro; return s?.id.startsWith('casa:') ? s.id.slice(5) : null; }
  nova(id) { const b = LISTA[id].base; return { t: '', renda: LISTA[id].renda, pago: 0, divida: 0, cofre: 0, tinta: ({ banda: 2, rangel: 0, prenda: 1, kilamba: 4, marginal: 4, propria: 4 })[id], fora: false, ganho: 0, gar: [], desp: {}, uso: 0, niv: Object.fromEntries(CHAVES.map((k, i) => [k, b[i]])) }; }

  // ---------- Portas, placas e marcas no mapa ----------
  monta(id) {
    const g = this.g, n = g.n, F = this.F[id], L = LISTA[id], P = PLANTAS[L.planta], eu = this; this.c[id] = this.nova(id);
    n.interior({ id: 'casa:' + id, nome: L.nome, legenda: '', semMissao: true, sairTexto: 'Sair de casa', tam: P.tam, saida: P.saida, pisos: P.pisos, vao: 1.2, get cores() { return { chao: P.chao, parede: TINTAS[eu.c[id].tinta].a, tecto: '#efe9dc' }; }, luz: s => this.ambiente(s),
      porta: { x: F.x, z: F.z, y: F.y, yaw: F.yaw, semPolicia: true, quando: () => this.tem(id) && !this.c[id].fora, texto: () => `Entrar em casa · ${L.nome}` }, constroi: (k, s) => this.ergue(id, k, s), entra: s => this.chegou(id, s), update: (s, dt) => this.dentro(id, s, dt) });
    n.lugar({ id: 'garagem:' + id, x: F.x, z: F.z, y: F.y, r: 2.4, tecla: 'T', texto: () => `Garagem · ${this.c[id].gar.length} de ${L.garagem}`, quando: () => this.tem(id) && this.c[id].gar.length > 0, faz: () => this.garagem(id) });
    n.lugar({ id: 'guardar:' + id, x: F.x, z: F.z, r: 13, tecla: 'T', modo: 'carro', texto: () => this.c[id].gar.length < L.garagem ? 'Guardar na garagem' : 'Garagem cheia', quando: () => L.garagem > 0 && this.tem(id) && !g.missions.run && !g.police.level, faz: () => this.guarda1(id) });
    n.marca('casa:' + id, { x: F.x, z: F.z, get longe() { return eu.tem(id) || !eu.minhas.length ? undefined : 170; }, get letra() { return eu.tem(id) ? 'K' : 'V'; }, get cor() { return eu.tem(id) ? '#2f8f6b' : '#8a6a3f'; }, get nome() { return eu.tem(id) ? 'A tua casa · ' + L.curto : 'Casa para arrendar · ' + L.curto; } });
    if (L.solta || L.propria) return; // o Sô Adão já tem a sua placa no muro, e a casa que se fez nunca esteve à venda
    // Placa na parede, ao lado da porta, enquanto a casa estiver livre
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; const x = cv.getContext('2d'); x.fillStyle = '#f3ecd8'; x.fillRect(0, 0, 256, 176); x.strokeStyle = '#b3261a'; x.lineWidth = 9; x.strokeRect(7, 7, 242, 162); x.fillStyle = '#b3261a'; x.textAlign = 'center'; x.font = '400 39px "Lilita One","Arial Black",sans-serif'; x.fillText('ARRENDA-SE', 128, 58, 224); x.fillText('VENDE-SE', 128, 102, 224); x.fillStyle = '#2a211a'; x.font = '700 21px Arial'; x.fillText('Trata: ' + MICH[L.quem].curto.replace(/^(O|A) /, ''), 128, 143, 224);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = this.q[id] = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.66), g.M.quadro(tx)); m.position.set(F.px + F.nz * 1.62 + F.nx * 0.14, F.y + 1.62, F.pz - F.nx * 1.62 + F.nz * 0.14); m.rotation.y = F.yaw; m.updateMatrixWorld(); m.matrixAutoUpdate = false; g.scene.add(m);
  }
  dicas(n) {
    const D = (id, titulo, txt, quando, toque) => n.dica({ id: 'casas:' + id, grupo: 'Casas', titulo, txt, quando, toque });
    D('micheiro', 'Cubico à vista', 'Esta casa está livre. Fala com quem está à porta: o preço regateia-se.', () => this.perto && !this.tem(this.perto)); D('minha', 'Casa tua', 'Aqui podes dormir, cozinhar, mudar de roupa e guardar kumbu no cofre.', () => this.aqui && this.tem(this.aqui));
    D('garagem', 'Garagem', 'Pára o carro perto da porta e carrega em <b>T</b> para o guardares. A pé, <b>T</b> tira-o.', () => this.perto && this.tem(this.perto) && LISTA[this.perto].garagem > 0, 'Pára o carro perto da porta e toca em «Guardar na garagem». A pé, «Garagem» tira-o.'); D('kumbu', 'Já dá para um cubico', 'Já tens kumbu para arrendar um quarto. Procura a chave verde no mapa.', () => !this.minhas.length && this.g.player.money > 2900 && this.g.time > 240 && !this.g.missions.run);
  }
  volta() { for (const id in this.q) this.q[id].visible = !this.tem(id); }
  ambiente(s) { const h = this.g.sky.hour, d = clamp(1 - Math.abs(h - 12.4) / 6.4, 0, 1), k = this.semLuz > 0 ? 0.2 : 1; return [(0.2 + d * 0.2) * k + d * 0.05, (0.185 + d * 0.2) * k + d * 0.055, (0.17 + d * 0.185) * k + d * 0.06]; }

  // ---------- A sala: o que lá está e o que se faz em cada sítio ----------
  ergue(id, k, s) {
    const g = this.g, n = g.n, c = this.c[id], L = LISTA[id], meu = this.tem(id), M = MICH[L.quem], o = this.o[id] = PLANTAS[L.planta].faz(k, s, { niv: c.niv, tinta: c.tinta, hora: () => g.sky.hour, chuva: () => g.sky.rain, meu, miudos: meu && n.m.familia?.s.casa === id ? n.m.familia.s.F.length : 0 }); s.meu = meu; limpaBancada(s); o.f0 = s.focos.map(f => f.k); o.hp = g.sky.hour;
    const P = (nome, q, r, texto, faz, op) => q && k.lugar({ id: `casa:${id}:${nome}`, x: q[0] ?? q.x, z: q[1] ?? q.z, r, texto, faz, ...op });
    if (meu) {
      P('cama', o.cama, 1.55 + o.cama.larg * 0.14, 'Dormir', () => this.dorme()); P('sofa', o.sofa, 1.5, () => c.niv.tv && !this.semLuz ? 'Ver televisão' : 'Sentar', () => this.senta(id)); P('cozinha', o.cozinha, 1.25, () => this.temCompras() ? 'Arrumar as compras' : 'Cozinhar', () => this.temCompras() ? this.arruma(id) : this.cozinha(id)); P('banho', o.banho, 1.15, 'Tomar banho', () => this.banho(id)); P('roupa', o.roupa, 1.15, 'Guarda-roupa', () => n.m.perfil?.abre('roupa')); P('som', o.som, 1.15, 'Pôr música', () => n.m.musica?.abre()); P('cofre', o.cofre, 1.05, 'Abrir o cofre', () => this.cofre(id)); P('obras', o.obras, 1.15, 'Móveis, pintura e contas', () => this.obras(id)); n.m.familia?.lar.poe(id, k, s, o);
    } else k.pessoa({ x: ESPERA[L.planta][0], z: ESPERA[L.planta][1], yaw: PI, look: M.look, nome: M.nome, olha: true, texto: `Falar com ${M.curto.replace(/^O /, 'o ').replace(/^A /, 'a ')} · negociar`, quando: () => this.vis?.id === id, faz: e => this.negoceia(id, e) });
  }
  chegou(id, s) { const g = this.g, c = this.c[id]; this.tj = 0; if (c.novo?.length && !this.vis) { const L = [...new Set(c.novo)].map(k => MOVEIS[k][1][c.niv[k]]), t = L.length > 1 ? `A entrega chegou: ${L.length} peças, tudo montado` : `A entrega chegou: ${L[0].toLowerCase()}`; c.novo = undefined; g.n.daqui(1.4, () => g.hud.toast(t, 'bom')); } this.janelas(id, true); if (!this.vis && c.t) { this.morada = id; if (c.divida > 0) g.hud.toast(`Renda em atraso: tens ${max(1, round(PRAZO - c.divida))} horas para pagar ${fmtKz(c.renda)}`, 'alerta'); } if (this.vis) { this.vis.visto = {}; this.vis.t = g.time + 2.5; } this.luzT = g.time + 50 + Math.random() * 60; s.neon = s.grupo.children.filter(m => m.material === g.M.neon); this.electrico(s); if (!this.vis) g.n.m.familia?.lar.chegou(id, s); }
  // Janelas: a vista e a luz que entra mudam com as horas
  janelas(id, ja) { const g = this.g, o = this.o[id], h = g.sky.hour; if (!o || !ja && Math.abs(h - o.hp) < 0.34) return; if (ja && Math.abs(h - o.hp) < 0.02) return; o.hp = h; for (const j of o.janelas) { j.q.pinta((c, W, H) => vista(c, W, H, { tipo: LISTA[id].vista || j.tipo, hora: h, chuva: g.sky.rain, sem: j.sem })); if (j.l) { const [cor, f] = luzJanela(h); j.l.cor = this.sala(id).k.cor(cor); j.l.k = f; } } o.f0 = o.f0.map((f, i) => { const s = this.sala(id).focos[i], j = o.janelas.find(j => j.l === s); return j ? j.l.k : f; }); }
  dentro(id, s, dt) {
    const g = this.g, n = g.n, o = this.o[id], T = g.time; if (!o) return; this.tj -= dt; if (this.tj <= 0) { this.tj = 3; this.janelas(id); } n.m.familia?.lar.vive(id, s, dt);
    if (o.tv?.ecra && (this.tt -= dt) <= 0) { this.tt = this.cena ? 0.12 : 0.45; o.tt = (o.tt || 0) + (this.cena ? 0.12 : 0.45); const liga = !this.semLuz, N = n.m.missoes?.folha?.[0]; o.tv.ecra.pinta((c, W, H) => { if (!liga) { c.fillStyle = '#050608'; c.fillRect(0, 0, W, H); return; } emissao(c, W, H, { t: o.tt, noticia: N?.t || 'Marginal cheia para ver o nascer do sol', graus: round(24 + 7 * sin((g.sky.hour - 8) / 24 * 6.283)), chuva: g.sky.rain }); }); }
    if (this.luzDe(id) && !this.vis && T > this.luzT && !g.cut) { if (this.semLuz) { this.semLuz = 0; this.luzT = T + this.luzDe(id) * 60 * (0.6 + Math.random()); g.hud.toast('A luz voltou! A rua toda grita: «Luuuz!»', 'bom'); g.audio.voz?.('claque', g.player.pos.x + 6, ALTO + 1, g.player.pos.z); } else { this.semLuz = 1; this.luzT = T + 24 + Math.random() * 26; g.hud.toast('Foi-se a luz. Acende-se a vela.', 'alerta'); g.audio.burst(0.12, 900, 90, 0.3); } this.electrico(s); }
    if (this.vis?.id === id && !n.falando && !g.cut && T > (this.vis.t || 0)) { const M = MICH[LISTA[id].quem], p = g.player.pos, J = o.janelas[0]?.q.position; for (const [k, q] of [['cama', o.cama], ['sofa', o.sofa], ['cozinha', { x: o.cozinha[0], z: o.cozinha[1] }], ['banho', { x: o.banho[0], z: o.banho[1] }], ['janela', J]]) if (q && M.ve[k] && !this.vis.visto[k] && hypot(q.x + s.O.x - p.x, q.z + s.O.z - p.z) < 1.9) { this.vis.visto[k] = 1; this.vis.t = g.hud.diz(M.nome, M.ve[k]).fim + 0.6; break; } }
  }
  // Com e sem luz: os candeeiros apagam-se, as janelas continuam a dar a sua
  electrico(s) { const id = s.id.slice(5), o = this.o[id]; if (!o) return; s.focos.forEach((f, i) => { const j = o.janelas.some(j => j.l === f); f.k = this.semLuz && !j ? 0 : o.f0[i]; }); for (const m of s.neon || []) m.visible = !this.semLuz; this.tt = 0; }

  // ---------- Micheiros ----------
  poeMicheiro(id) {
    const g = this.g, n = g.n, F = this.F[id], M = MICH[LISTA[id].quem]; if (M.e && !M.e.gone) return; let q = null; for (const [u, d] of [[-1.9, 0.5], [1.9, 0.9], [-2.4, 1.2], [0.2, 1.9]]) { const x = F.x + F.nz * u + F.nx * d, z = F.z - F.nx * u + F.nz * d, y = g.city.ground(x, z); if (Math.abs(y - F.y) < 0.9 && !g.phys.cast(F.x, F.y + 1, F.z, x - F.x, 0, z - F.z, 1, FG.RAY_STATIC)) { q = V(x, y, z); break; } } q ||= V(F.x + F.nx, g.city.ground(F.x + F.nx, F.z + F.nz), F.z + F.nz);
    const e = M.e = g.peds.spawn({ pos: q, look: M.look, set: { keep: true, friend: true, st: 'idle', yaw: F.yaw, wt: 1e9 } }); if (!e) return; e.yaw = F.yaw; M.id = id; M.pt = g.time + 3; n.lugar({ id: 'micheiro:' + id, pos: e.pos, x: q.x, z: q.z, r: 2.7, texto: `Falar com ${M.nome} · casa livre`, quando: () => !e.gone && e.st !== 'rag', semPolicia: true, faz: () => this.fala(id, e) });
  }
  tiraMicheiro(id, anda) { if (LISTA[id].propria) return; const n = this.g.n, M = MICH[LISTA[id].quem], e = M.e; n.tira('micheiro:' + id); M.e = null; if (!e || e.gone) return; if (anda) { e.keep = e.friend = false; e.larga?.(); e.st = 'walk'; e.wt = 0; } else this.g.peds.remove(e); }
  ola() { const h = this.g.sky.hour; return h < 5 || h >= 19 ? 'Boa noite.' : h < 12 ? 'Bom dia.' : 'Boa tarde.'; }
  async fala(id, e) {
    const g = this.g, n = g.n, L = LISTA[id], M = MICH[L.quem], c = this.c[id], S = g.stats.mich ||= {}; let r = await n.conversa(M.nome, S[id] ? M.volta : [`${this.ola()} ${M.ola[0]}`, M.ola[1]], ['Ver a casa por dentro', `Quanto custa?`, 'Agora não'], { corpo: e }); S[id] = 1; if (r === 0) return this.visita(id); if (r === 1) return this.negoceia(id, e); if (r === 2) n.conversa(M.nome, M.adeus, null, { corpo: e });
  }
  async visita(id) { const g = this.g, s = this.sala(id); if (g.missions.run && !g.missions.run.salas) { g.hud.toast('Acaba primeiro a missão'); return; } if (s.montada && s.meu !== false) s.desmonta(); this.vis = { id, visto: {} }; if (!await g.n.entra('casa:' + id, { calado: true })) { this.vis = null; return; } g.hud.zona('Visita', LISTA[id].nome); }
  // Regateio: três propostas, e quem pede de mais perde a paciência do outro lado
  async negoceia(id, e) {
    const g = this.g, n = g.n, L = LISTA[id], M = MICH[L.quem], c = this.c[id], B = c.neg ||= { f: M.incha, calma: M.calma, min: M.teima + Math.random() * 0.08 }, diz = (t, op, seg = 25) => n.conversa(M.nome, t, op, { corpo: e, seg }), renda = () => cem(L.renda * B.f), preco = () => cem(L.preco * B.f), entrada = () => renda() * 3, total = () => cem(preco() * 1.05);
    let t = `${M.preco} ${fmtKz(renda())} por semana${L.preco ? `, ou ${fmtKz(preco())} e a casa é tua` : ''}.`; for (;;) {
      const r = await diz(t, [{ t: `Arrendar: duas semanas e a comissão, ${fmtKz(entrada())}`, v: 'renda', ok: n.tem(entrada()) }, ...(L.preco ? [{ t: `Comprar, com papéis e comissão: ${fmtKz(total())}`, v: 'compra', ok: n.tem(total()) }] : []), { t: 'Pedir um desconto', v: 'menos', ok: B.calma > 0 }, { t: 'Vou pensar', v: 'nada' }]);
      if (r === 'renda' || r === 'compra') { const v = r === 'renda' ? entrada() : total(); if (!n.paga(v, r === 'renda' ? 'Duas semanas e comissão' : 'Casa, papéis e comissão')) return; e?.gesto?.(POSE.mostra, 2); await diz(M.fecho); return this.assina(id, r, renda()); }
      if (r !== 'menos') { if (r === 'nada') await diz(M.adeus); return; }
      const d = await n.conversa(M.nome, 'E quanto tinhas em mente?', [{ t: 'Só um bocadinho: menos 10%', v: 0.1 }, { t: 'Um preço de vizinho: menos 20%', v: 0.2 }, { t: 'Metade é que era: menos 35%', v: 0.35 }], { corpo: e }); if (!d) return; const f = B.f * (1 - d); B.calma--;
      if (f >= B.min) { B.f = f; e?.gesto?.(POSE.conversa, 2); t = `${pick(M.desce)} Fica ${fmtKz(renda())} por semana${L.preco ? `, ou ${fmtKz(preco())} de vez` : ''}.`; } else { e?.gesto?.(POSE.discute, 2); t = B.calma > 0 ? pick(M.nao) : M.chega; }
    }
  }
  // calado: as chaves foram entregues dentro de uma missão, que já diz o que há a dizer
  async assina(id, modo, renda, calado) {
    const g = this.g, n = g.n, c = this.c[id], L = LISTA[id], s = this.sala(id), cavalgou = c.t; c.t = modo; c.renda = renda || c.renda; c.divida = 0; c.fora = false; if (modo === 'renda') c.pago = SEMANA * 2; c.neg = null; this.morada = id; g.stats.casas = (g.stats.casas || 0) + (cavalgou ? 0 : 1); this.volta(); this.tiraMicheiro(id, !this.vis); if (!calado) { g.audio.success(); g.hud.banner('Chaves na mão', `${L.nome} · ${modo === 'renda' ? 'arrendado por ' + fmtKz(c.renda) + ' à semana' : 'é teu, com papel passado'}`, 'bom'); n.m.missoes?.publica?.('Mais uma casa com luz acesa', `${n.nome()} mora agora em ${L.nome}. Quando é a festa?`); } n.avisa('casa', id, modo); g.save(); this.vis = null; if (s.montada) { await s.refaz(); if (n.dentro === s) this.chegou(id, s); } }

  // ---------- Dormir ----------
  async ate(f, seg) { const n = this.g.n, t = this.g.time + seg; while (!f() && this.g.time < t) await n.espera(0.04); return !!f(); }
  // Um ponto da sala (coordenadas dela) de onde se vê (x, y, z) sem parede pelo meio
  camara(s, x, y, z, dx, dz, d, h) { const l = hypot(dx, dz) || 1, A = V(s.O.x + x, ALTO + y, s.O.z + z), D = V(dx / l, (h - y) / d, dz / l), c = this.g.phys.cast(A.x, A.y + 0.35, A.z, D.x, D.y, D.z, d + 0.3, FG.RAY_CAM), k = c ? max(0.9, c.timeOfImpact - 0.3) : d; return { A, P: V(A.x + D.x * k, A.y + D.y * k + 0.2, A.z + D.z * k) }; }
  async dorme() {
    const g = this.g, n = g.n, id = this.aqui, s = n.dentro, p = g.player; if (!id || !this.tem(id) || g.cut) return; if (g.police.level) { g.hud.toast('Com a polícia atrás ninguém dorme', 'alerta'); return; } if (g.missions.run && !g.missions.run.salas || n.act) { g.hud.toast('Acaba primeiro o que tens em mãos'); return; }
    const h0 = g.sky.hour, faltam = H => (H - h0 + 24) % 24 || 24; let h = 0; const C = !!g.comum?.on, m = n.menu({ titulo: 'Dormir', sub: `São ${g.sky.clock}. A cama está feita.`, itens: C ? [{ nome: 'Dormir', desc: 'Acordas com a vida cheia. Nas cidades online a hora é de todos e não salta', faz: () => { h = 7; } }, { nome: 'Uma soneca', desc: 'Só para enganar o calor', faz: () => { h = 2; } }] : [{ nome: 'Até de manhã', desc: `Acordas às 6h00, ao nascer do sol · ${round(faltam(6))} h`, faz: () => { h = faltam(6); } }, { nome: 'Uma soneca', desc: 'Duas horas, só para enganar o calor', faz: () => { h = 2; } }, { nome: 'Até à noite', desc: `Acordas às 19h00, ao cair da noite · ${round(faltam(19))} h`, faz: () => { h = faltam(19); } }] }); await m.espera; if (!h || g.dying || n.dentro !== s) return;
    const B = this.o[id].cama, b = p.b, lado = B.larg > 1.2 ? B.larg * 0.245 : n.m.familia?.juntos ? 0.23 : 0, [lx, lz] = B.P(lado, -0.03), t0 = g.time, pausa = ms => new Promise(r => setTimeout(r, ms)), cx = this.camara(s, B.x, B.topo + 0.2, B.z, -B.x * 0.8 + 0.3, -B.z * 0.8 + 0.5, 2.7, 1.75), olha = c => { c.position.copy(cx.P); c.lookAt(cx.A); };
    g.cut = true; g.fade(1); await pausa(420); if (h > 4) n.m.familia?.lar.deita(); p.preso = true; p.guia = dt => { b.root.visible = true; b.pose(dt, { speed: 0 }); naCama(b, s.O.x + lx, ALTO + B.topo, s.O.z + lz, B.yaw, { t: g.time, r: smooth(0.5, 1.9, g.time - t0) }); }; n.vista = olha; g.fade(0); await pausa(1700); g.fade(1); await pausa(650);
    try { if (g.sky.avanca(h)) { this.h0 = g.sky.hour; this.conta(h); } if (!this.tem(id)) return; p.health = 100; p.dmg = 0; p.stam = 1; p.energia = h > 4 ? 120 : 45; g.stats.noites = (g.stats.noites || 0) + 1; this.janelas(id, true); this.electrico(s); if (g.sky.hour > 5 && g.sky.hour < 8 && id !== 'marginal') this.galo(); g.fade(0); await pausa(1500); g.hud.diz(n.nome(), pick(SONHOS)); g.fade(1); await pausa(420); } finally { n.vista = null; p.guia = null; p.preso = false; levantado(b); const [ax, az] = B.P(B.larg / 2 + 0.5, 0.35), q = s.montada ? s.livreEm(ax, az) : [0, 0]; if (n.dentro === s) p.place(s.O.x + q[0], ALTO + 0.06, s.O.z + q[1], B.yaw); b.root.rotation.set(0, p.yaw, 0); p.cam.t = null; n.m.familia?.lar.acorda(); g.cut = false; g.fade(0); }
    g.hud.banner(`${g.sky.clock}`, h > 4 ? 'Corpo descansado: vida cheia e mais fôlego' : 'Uma soneca faz milagres', 'bom'); g.save(); n.avisa('dormiu', id, h);
  }
  galo() { const a = this.g.audio; [[520, 700, 0.14, 0], [700, 640, 0.12, 0.17], [660, 980, 0.2, 0.32], [980, 560, 0.62, 0.5]].forEach(([f, t, d, w]) => a.tone(f, t, d, 0.05, 'sawtooth', w)); }

  // ---------- Sala: sofá e televisão ----------
  // X = { s, o, luz(), janelas() }: um sofá que não é teu (js/portas/casa.js)
  async senta(id, X) {
    const g = this.g, n = g.n, s = X?.s || this.onde(id), p = g.player, o = X?.o || this.o[id], S = o?.sofa; if (!s || !S || this.cena) return; let fim = false; if (!n.comeca('sofa', () => { fim = true; })) { g.hud.toast('Agora não: acaba primeiro o que tens em mãos'); return; }
    const q = new Guia(g), W = (dx, dz) => { const [a, b] = S.P(dx, dz); return [s.O.x + a, s.O.z + b]; }, C = this.cena = { perto: 0, fim: () => { fim = true; } }; let k = 0, kv = 0; q.liga(); p.guia = dt => { q.passo(dt); k = damp(k, kv, 7, dt); if (k > 0.002) p.b.root.position.y = lerp(p.b.root.position.y, ALTO - S.baixa, k); };
    try {
      q.vai(...W(S.lug[0], 0.98), S.yaw, 1.7); await this.ate(() => q.la || fim, 5); if (fim) return; q.senta = S.baixa; q.pose = POSE.senta; kv = 1; q.vai(...W(...S.lug), S.yaw, 1.3); const T = o.tv?.ecra?.position, m = T ? V(s.O.x + T.x, ALTO + T.y, s.O.z + T.z) : V(...[W(0, 2)[0], ALTO + 1, W(0, 2)[1]]), a = V(p.pos.x, ALTO + 0.9, p.pos.z), dx = m.x - a.x, dz = m.z - a.z, l = hypot(dx, dz) || 1, lado = this.camara(s, S.x, 1.1, S.z, -dx * 0.5 - dz * 0.75, -dz * 0.5 + dx * 0.75, 2.3, 1.7), olho = (P, A) => { if (C.perto && T) { P.set(m.x - dx / l * 1.5, m.y + 0.05, m.z - dz / l * 1.5); A.copy(m); return 48; } P.copy(lado.P); A.copy(a).lerp(m, 0.42); A.y = ALTO + 1; return 58; }; await n.espera(0.5); this.olho.usa(olho, this);
      let pr = -1; C.passo = () => { if (g.dying || n.dentro !== s) { fim = true; return; } const tv = o.tv?.ecra && !(X ? !X.luz() : this.semLuz); if (n.accao('sofa:sai', 'Levantar', { sempre: true, d: 0 })) { fim = true; return; } if (tv && n.accao('sofa:perto', C.perto ? 'Ver a sala' : 'Ver de perto', { tecla: 'T', sempre: true, d: 0 })) C.perto = C.perto ? 0 : 1; const C2 = !!g.comum?.on; if ((!C2 || g.time > (C.prox || 0)) && n.accao('sofa:hora', C2 ? 'Descansar um pouco' : 'Deixar passar uma hora', { tecla: 'N', sempre: true, d: 0 })) { C.prox = g.time + 20; if (g.sky.avanca(1)) { this.h0 = g.sky.hour; this.conta(1); } p.health = min(100, p.health + 12); p.stam = 1; if (X) X.janelas?.(); else this.janelas(id, true); g.hud.toast(C2 ? 'Soube bem' : `São ${g.sky.clock}`); } const P = floor((o.tt || 0) / 9) % 5; if (tv && P !== pr) { pr = P; const A = g.audio; if (P === 0) { A.tone(660, 660, 0.09, 0.03, 'square'); A.tone(880, 880, 0.16, 0.03, 'square', 0.12); } else if (P === 1) A.burst(1.6, 700, 1400, 0.035, 'bandpass', 0.6); else if (P === 2) A.tone(520, 1040, 0.22, 0.03, 'triangle'); else if (P === 4) A.tone(330, 294, 0.6, 0.03, 'sine'); } }; await this.ate(() => fim, 1e9);
    } finally { C.passo = null; this.olho.solta(this); C.perto = 0; if (n.dentro === s && !g.dying) { kv = 0; q.senta = 0; q.pose = 0; p.preso = true; p.guia = dt => { q.passo(dt); k = damp(k, 0, 9, dt); if (k > 0.01) p.b.root.position.y = lerp(p.b.root.position.y, ALTO - S.baixa, k); }; q.vai(...W(S.lug[0], 0.98), undefined, 1.6); await this.ate(() => q.la, 2.5); } this.cena = null; q.larga(); if (n.act?.nome === 'sofa') n.acaba('fim'); }
  }
  // ---------- Cozinha e banho ----------
  cozinha(id) {
    const g = this.g, n = g.n, c = this.c[id], nv = c.niv.cozinha, T = doses(c), D = q => (T >= custoDoses(q.kz) ? custoDoses(q.kz) : 0); n.menu({ titulo: 'Cozinha', sub: T ? `Na despensa há ${T} ${T === 1 ? 'dose' : 'doses'}. O que faltar compra-se na praça.` : `${MOVEIS.cozinha[1][nv]}. O preço é o das compras na praça. Com compras em casa, cozinha-se de graça.`, itens: PRATOS.map(q => ({ nome: q.nome, desc: q.n > nv ? `${q.desc} · precisas de ${MOVEIS.cozinha[1][q.n].toLowerCase()}` : `${q.desc} · +${q.vida} de vida, fôlego para ${q.folego} segundos`, ok: q.n <= nv, ...(D(q) ? { valor: `${D(q)} doses` } : { preco: q.kz }), faz: () => { n.daqui(0.1, () => this.faz1(id, q, D(q))); } })) }); }
  // As compras que vêm na mochila passam para a bancada e para a despensa desta casa
  temCompras() { const M = this.g.n.m.lojas?.mochila; if (M) for (const k in M) if (M[k] > 0 && eCasa(k)) return true; return false; }
  arruma(id) {
    const g = this.g, n = g.n, p = g.player, s = this.onde(id), o = this.o[id], c = this.c[id], J = n.m.lojas; if (!s || !o?.banca || !J || p.emb || p.guia || p.st !== 'foot' || n.act) return; if (p.colo) { g.hud.toast('Pousa primeiro o que tens nas mãos', 'alerta'); return; } const d0 = doses(c);
    p.emb = new Arruma(p, J, s, { q: o.banca, n: o.nivel, c, postas: s.postas ||= {} }, () => { const d = doses(c), falta = this.temCompras(); if (d === d0 && falta) return; g.save(); if (falta) return; n.m.familia?.compras?.(id, d - d0); g.hud.toast(d > d0 ? `Despensa: ${d} doses para cozinhar` : 'Compras arrumadas', 'bom'); });
  }
  // Gasta doses da despensa de casa (a família também come); falso se não chegarem
  daDespensa(id, d) { const c = this.c[id]; return !!c && gasta(c, d); }
  async faz1(id, q, d = 0) {
    const g = this.g, n = g.n, s = this.onde(id), o = this.o[id], p = g.player; let fim = false; if (!s || !n.comeca('cozinha', () => { fim = true; })) { if (!d) n.recebe(q.kz, undefined, true); return; } if (d) gasta(this.c[id], d); const G2 = new Guia(g), sul = o.cozinha[1] > 0 ? 0 : PI, x = s.O.x + o.cozinha[0], z = s.O.z + o.cozinha[1]; G2.liga();
    try { G2.vai(x, z, sul, 1.7); await this.ate(() => G2.la || fim, 4); if (fim) return; G2.pose = POSE.mexe; G2.segura('colher'); const cx = this.camara(s, o.cozinha[0], 1.15, o.cozinha[1], cos(sul) * 0.9 + 0.2, -cos(sul) * 0.8, 2.1, 1.65); this.olho.usa((P, A) => { P.copy(cx.P); A.copy(cx.A); return 50; }, this); for (let i = 0; i < 5 && !fim; i++) { g.audio.burst(0.5, 2600, 1500, 0.05, 'bandpass', 0.8); await n.espera(0.65); } if (fim) return; if (g.sky.avanca(q.h)) { this.h0 = g.sky.hour; this.conta(q.h); } G2.segura('comida'); G2.pose = POSE.come; G2.yaw = sul + PI; await this.ate(() => fim, 3); if (fim) return; p.health = min(100, p.health + q.vida); p.stam = 1; p.energia = max(p.energia || 0, q.folego); g.stats.cozinhou = (g.stats.cozinhou || 0) + 1; g.audio.ui(1); g.hud.toast(`${q.nome}: ${pick(['está no ponto', 'cheira a domingo', 'a avó aprovava', 'o prato ficou limpo'])}`, 'bom'); }
    finally { this.olho.solta(this); G2.larga(); if (n.act?.nome === 'cozinha') n.acaba('fim'); this.janelas(id, true); }
  }
  async banho(id) {
    const g = this.g, n = g.n, s = this.onde(id), a = this.o[id].agua, p = g.player; if (!s || g.cut) return; const falta = a === 0 || a === 1 && Math.random() < 0.35; if (a === 1 && falta) { const r = await n.escolhe([{ t: 'Não há água. Banho de balde', v: 1 }, { t: 'Fica para depois', v: 0 }]); if (!r || n.dentro !== s) return; }
    g.cut = true; g.fade(1); await new Promise(r => setTimeout(r, 450)); for (let i = 0; i < (falta ? 3 : 5); i++) { g.audio.burst(falta ? 0.5 : 0.7, falta ? 1800 : 3200, falta ? 400 : 2600, falta ? 0.22 : 0.09, falta ? 'lowpass' : 'highpass', 0.7); await new Promise(r => setTimeout(r, falta ? 520 : 380)); } if (g.sky.avanca(0.4)) { this.h0 = g.sky.hour; this.conta(0.4); } const sab = this.c[id].desp.sabao > 0; if (sab && Math.random() < 0.34) tira1(this.c[id], 'sabao'); p.health = min(100, p.health + (sab ? 30 : 15)); p.stam = 1; this.janelas(id, true); g.cut = false; g.fade(0); g.hud.toast(falta ? 'Banho de balde: gasta metade da água' : sab ? 'Banho com sabão: até a rua agradece' : 'Banho tomado. Pele nova!', 'bom');
  }

  // ---------- Cofre, móveis, pintura e contas ----------
  cofre(id) { const n = this.g.n, c = this.c[id], p = this.g.player, por = v => ({ nome: v === 1e9 ? 'Guardar tudo' : `Guardar ${fmtKz(v)}`, ok: p.money >= (v === 1e9 ? 1 : v), fica: true, faz: () => { const k = min(p.money, v); p.money -= k; c.cofre += k; this.g.save(); } }), tira = v => ({ nome: v === 1e9 ? 'Tirar tudo' : `Tirar ${fmtKz(v)}`, ok: c.cofre >= (v === 1e9 ? 1 : v), fica: true, faz: () => { const k = min(c.cofre, v); c.cofre -= k; p.money += k; this.g.save(); } }); this.g.audio.porta?.('ferro'); n.menu({ titulo: 'Cofre', sub: () => `Lá dentro: ${fmtKz(c.cofre)} · contigo: ${fmtKz(p.money)}. O que está no cofre não se perde.`, itens: () => [por(1000), por(10000), por(1e9), tira(1000), tira(10000), tira(1e9)] }); }
  async obras(id) {
    const g = this.g, n = g.n, c = this.c[id], L = LISTA[id], s = this.sala(id); let muda = null; const itens = () => [{ titulo: 'Móveis' }, ...CHAVES.map(k => { const [nome, N, K] = MOVEIS[k], v = c.niv[k], p = K[v + 1]; return v >= teto(id, k) ? { nome, desc: N[v], valor: v > 1 ? 'Do melhor' : 'Não cabe maior', ok: false } : { nome: `${nome}: ${N[v + 1]}`, desc: `Agora: ${N[v]}`, preco: p, faz: () => { c.niv[k]++; c.gasto = (c.gasto || 0) + p; muda = `${N[c.niv[k]]}: já está no sítio`; } }; }), { titulo: 'Pintura' }, ...TINTAS.map((T, i) => ({ nome: T.nome, desc: i === c.tinta ? 'É a cor que está nas paredes' : 'Paredes, colcha e sofá a condizer', cor: T.a, ok: i !== c.tinta, preco: i === c.tinta ? 0 : 1200, faz: () => { c.tinta = i; muda = `Paredes pintadas de ${T.nome.toLowerCase()}`; } })), { titulo: 'A casa' }, ...this.contas(id)];
    const h = n.menu({ titulo: L.nome, sub: () => this.estado(id), itens }); await h.espera; if (muda && n.dentro === s) { await s.refaz(); this.chegou(id, s); g.audio.success(); g.hud.toast(muda, 'bom'); g.save(); }
  }
  // Comprado numa loja (js/mod/hiper.js): o que se pode melhorar em casa, e a entrega, que já lá está quando se volta
  naLoja(id) { const c = this.c[id]; return CHAVES.map(k => { const [nome, N, K] = MOVEIS[k], v = c.niv[k]; return { k, nome, agora: N[v], novo: N[v + 1], preco: v >= teto(id, k) ? 0 : K[v + 1] }; }); }
  encomenda(id, k, kz) { const c = this.c[id], s = this.sala(id); if (!c || c.niv[k] >= teto(id, k)) return false; c.niv[k]++; c.gasto = (c.gasto || 0) + kz; (c.novo ||= []).push(k); if (s?.montada && this.g.n.dentro !== s) s.desmonta(); this.g.save(); return true; }
  estado(id) { const c = this.c[id]; return c.t === 'compra' ? (c.fora ? `Arrendada a outros por ${fmtKz(cem(c.renda * 0.7))} por semana` : 'A casa é tua') : c.divida > 0 ? `Renda em atraso há ${round(c.divida)} horas` : `Renda de ${fmtKz(c.renda)} por semana, paga por mais ${c.pago > 47 ? round(c.pago / 24) + ' dias' : round(c.pago) + ' horas'}`; }
  contas(id) {
    const g = this.g, n = g.n, c = this.c[id], L = LISTA[id], O = []; if (c.t === 'renda') { O.push({ nome: 'Pagar mais uma semana', desc: 'Ficas com a renda adiantada', preco: c.renda, fica: true, faz: () => { c.pago += SEMANA; c.divida = 0; g.save(); } }, { nome: 'Comprar a casa', desc: 'O senhorio desconta-te a comissão', preco: L.preco, faz: () => { n.daqui(0.2, () => this.assina(id, 'compra')); } }, { nome: 'Entregar as chaves', desc: 'O contrato acaba e levas o que está no cofre', faz: () => { n.daqui(0.2, () => this.deixa(id, 0, 'Entregaste as chaves')); } }); }
    else { const v = cem((c.valor || L.preco) * 0.75 + (c.gasto || 0) * 0.4); O.push({ nome: 'Pôr a casa a render', desc: `Rende ${fmtKz(cem(c.renda * 0.7))} por semana, mas não podes entrar`, faz: () => { n.daqui(0.2, async () => { if (this.onde(id)) await n.sai(); c.fora = true; c.ganho = 0; g.hud.banner('Casa arrendada', `${L.nome}: a renda cai todas as semanas`, 'bom'); g.save(); }); } }, { nome: 'Vender a casa', desc: 'Pagam-te menos do que deste', valor: '+' + fmtKz(v), faz: () => { n.daqui(0.2, () => this.deixa(id, v, 'Casa vendida')); } }); } return O;
  }
  // Para o telemóvel: as casas todas, as tuas e as livres
  linhas() { const g = this.g; return Object.keys(this.F).map(id => { const L = LISTA[id], F = this.F[id], c = this.c[id]; return { nome: L.nome, desc: c.t ? this.estado(id) : `${L.txt} Desde ${fmtKz(L.renda)} por semana.`, valor: c.fora ? 'Recuperar' : 'Ir lá', faz: () => { if (c.fora) { c.fora = false; g.hud.toast(`${L.nome}: o inquilino saiu, a casa é tua outra vez`); g.save(); return; } g.setRoute?.(F.x, F.z); g.hud.toast(`Caminho marcado para ${L.curto}`); } }; }); }
  async deixa(id, valor, titulo) {
    const g = this.g, n = g.n, c = this.c[id], M = n.m.frota, s = this.sala(id); if (this.onde(id)) { if (this.cena) { this.cena.fim(); await this.ate(() => !this.cena, 4); } await this.ate(() => !g.cut && !n.falando && !n.act, 9); await n.sai(); } if (c.cofre) n.recebe(c.cofre, 'O que estava no cofre'); if (valor) n.recebe(valor, titulo); for (const f of c.gar) if (f.meu && M && M.minhas.length < 12) { const L = M.lugarLivre(SPECS[f.t], this.F[id], 3, 90), e = { f: { ...f, x: L.x, z: L.z, y: L.yaw }, v: null }; delete e.f.meu; M.minhas.push(e); M.assinala(e); } s.desmonta(); this.c[id] = Object.assign(this.nova(id), LISTA[id].solta && { q: c.q, p: c.p }); if (LISTA[id].propria) this.despoe(id); if (this.morada === id || !this.c[this.morada]) this.morada = this.minhas[0]; this.volta(); g.hud.banner(titulo, LISTA[id].nome, valor ? 'bom' : undefined); n.avisa('semCasa', id); g.save(); }

  // ---------- Garagem ----------
  async guarda1(id) {
    const g = this.g, n = g.n, c = this.c[id], M = n.m.frota, p = g.player, v = p.car; if (!v || !M) return; if (c.gar.length >= LISTA[id].garagem) { g.hud.toast('Não cabe mais nenhum'); return; } if (v.cable || v.towed || v.S.L > 6.6 || v.S.police || v.remoto || v.leva || g.police.units?.some(u => u.v === v)) { g.hud.toast('Esse não cabe na garagem', 'alerta'); return; }
    g.cut = true; g.fade(1); g.audio.porta?.('ferro'); await new Promise(r => setTimeout(r, 500)); const meu = !!v.meu, f = M.ficha(v); p.exit(); if (meu) M.tira(v); if (f) { f.meu = meu ? 1 : 0; c.gar.push(f); v.remove(); const F = this.F[id]; p.place(F.x, F.y + 0.05, F.z, F.yaw); p.cam.t = null; g.hud.toast(`${nomeDe(f.t)} na garagem`, 'bom'); g.save(); } g.cut = false; g.fade(0);
  }
  garagem(id) {
    const g = this.g, n = g.n, c = this.c[id], M = n.m.frota; n.menu({ titulo: 'Garagem', sub: () => `${LISTA[id].nome} · ${c.gar.length} de ${LISTA[id].garagem}`, itens: () => c.gar.map((f, i) => ({ nome: nomeDe(f.t), desc: `Matrícula ${f.m}${f.meu ? '' : ' · sem papéis em teu nome'}`, cor: f.c, valor: 'Tirar', faz: () => { const L = M.lugarLivre(SPECS[f.t], this.F[id], 3, 70), meu = f.meu, v = M.deFicha(f, L); if (!v) return; c.gar.splice(i, 1); if (meu) M.minhas.push(M.regista(v)); else { v.abandoned = true; v.keep = false; } g.audio.porta?.('ferro'); g.hud.toast(`${nomeDe(f.t)} estacionado ali perto`); g.save(); } })) }); }

  // ---------- O tempo passa: rendas, inquilinos e despejos ----------
  conta(h) {
    const g = this.g, n = g.n, p = g.player; n.avisa('horas', h); for (const id in this.c) { const c = this.c[id], L = LISTA[id]; if (c.sai) continue; if (c.t === 'renda') { c.pago -= h; if (c.pago > 0) continue; if (n.m.familia?.renda(id, c.renda)) { c.pago = max(0, c.pago) + SEMANA; c.divida = 0; continue; } if (p.money >= c.renda) { p.money -= c.renda; c.pago = max(0, c.pago) + SEMANA; c.divida = 0; g.hud.toast(`Renda de ${L.curto} paga · −${fmtKz(c.renda)}`); continue; } const d = c.divida; c.divida -= c.pago; c.pago = 0; if (!d) g.hud.toast(`Venceu a renda de ${L.curto}: faltam ${fmtKz(c.renda)}. Tens dois dias.`, 'alerta'); else if (floor(d / 24) !== floor(c.divida / 24) && c.divida < PRAZO) g.hud.toast(`O senhorio de ${L.curto} já perguntou por ti`, 'alerta'); if (c.divida >= PRAZO) { c.sai = 1; this.deixa(id, 0, 'Despejo'); } } else if (c.t === 'compra' && c.fora && (c.ganho += h) >= SEMANA) { c.ganho -= SEMANA; n.recebe(cem(c.renda * 0.7), `Renda de ${L.curto}`); } } }
  update(dt) {
    const g = this.g, n = g.n, h = g.sky.hour; if (this.h0 === null) this.h0 = h; const d = (h - this.h0 + 24) % 24; this.h0 = h; if (d > 0 && d < 1) { this.ac = (this.ac || 0) + d; if (this.ac > 0.2) { const k = this.ac; this.ac = 0; this.conta(k); } }
    if (this.cena?.passo) this.cena.passo(); this.t -= dt; if (this.t > 0) return; this.t = 0.8; const P = g.player.pos; this.perto = null; if (n.dentro) return; for (const id in this.F) { const F = this.F[id], r = hypot(F.x - P.x, F.z - P.z), M = MICH[LISTA[id].quem]; if (r < 16) this.perto = id; if (LISTA[id].propria) continue; if (!this.tem(id) && r < 70) { this.poeMicheiro(id); const e = M.e; if (e && !e.gone && !n.falando && g.time > (M.pt || 0) && r > 4) { M.pt = g.time + 9 + Math.random() * 9; e.gesto?.(pick(M.pose), 4 + Math.random() * 4); } if (e && (e.st === 'walk' || e.st === 'flee') && hypot(e.pos.x - F.x, e.pos.z - F.z) > 9) this.tiraMicheiro(id); } else if (M.e && M.id === id && (this.tem(id) || r > 95)) this.tiraMicheiro(id); }
  }
  depois(dt) { this.olho.depois(dt); }

  // ---------- Começar em casa, gravar ----------
  comeca(s) { const g = this.g, n = g.n, id = this.morada, E = n.m.missoes?.esc || {}; if (E.quintal && !this.F.banda) this.poeBanda(E.quintal, E.porta); this.h0 = g.sky.hour; this.volta(); if (g.rede.on || !s || !id || !this.tem(id) || this.c[id].fora || !g.missions.done && !g.stats.noites) return; const F = this.F[id]; g.player.place(F.x, F.y + 0.05, F.z, F.yaw); g.focus.copy(g.player.pos); n.daqui(0.05, () => n.entra('casa:' + id)); }
  guarda() { const o = {}; for (const id of this.minhas) { const { neg, sai, ...c } = this.c[id]; o[id] = { ...c, pago: round(c.pago * 10) / 10, divida: round(c.divida * 10) / 10, ganho: round((c.ganho || 0) * 10) / 10 }; } return { c: o, m: this.morada }; }
  carrega(o) {
    this.h0 = null; const B = o?.c?.banda; if (B?.t === 'renda' && typeof B.q === 'string') this.poeBanda(B.q, B.p); const Q = o?.c?.propria, noLote = Q?.t === 'compra' && typeof Q.l === 'string' && this.poePropria(Q.l); if (!noLote) this.despoe('propria'); for (const id in this.F) { const s = this.sala(id), e = o?.c?.[id], c = this.c[id] = Object.assign(this.nova(id), LISTA[id].solta && { q: this.c[id].q, p: this.c[id].p }, LISTA[id].propria && { l: this.c[id].l, valor: num(e?.valor, 0, 1e6, 0), puxada: e?.puxada ? 1 : 0 }); if (s.montada && this.g.n.dentro !== s) s.desmonta(); if (e?.t !== 'renda' && e?.t !== 'compra') continue; c.t = e.t; c.renda = num(e.renda, 50, 1e6, c.renda); c.pago = num(e.pago, 0, 1e5, SEMANA); c.divida = num(e.divida, 0, PRAZO, 0); c.cofre = round(num(e.cofre, 0, 1e9, 0)); c.tinta = floor(num(e.tinta, 0, TINTAS.length - 1, c.tinta)); c.fora = !!e.fora; c.ganho = num(e.ganho, 0, SEMANA, 0); c.gasto = num(e.gasto, 0, 1e7, 0); Object.assign(c, limpaDesp(e.desp, e.uso)); if (Array.isArray(e.novo)) c.novo = e.novo.filter(k => CHAVES.includes(k)).slice(0, 14); for (const k of CHAVES) c.niv[k] = floor(num(e.niv?.[k], 0, 2, c.niv[k])); if (Array.isArray(e.gar)) c.gar = e.gar.filter(f => f && typeof f === 'object' && Object.hasOwn(SPECS, f.t)).slice(0, LISTA[id].garagem); }
    this.morada = o?.m && this.F[o.m] && this.tem(o.m) ? o.m : this.minhas[0]; this.volta();
  }
}
