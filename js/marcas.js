// Marcas e modelos de automóveis de Dikumby. Tudo inventado: nomes, emblemas e histórias são deste jogo.
// O emblema é desenhado por nós e serve na grelha, na traseira e nos menus (desenhaEmblema, emblemaURL).

const TAU = Math.PI * 2;
// Traço e enchimento num quadrado de -1 a 1, com o eixo dos y para baixo
const caminho = (c, p, fecha = true) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); if (fecha) c.closePath(); };
const placa = (c, forma, cor, aro) => { c.beginPath(); forma(c); c.fillStyle = aro; c.fill(); c.save(); c.scale(0.87, 0.87); c.beginPath(); forma(c); c.fillStyle = cor; c.fill(); c.restore(); };
const roda = c => c.arc(0, 0, 0.98, 0, TAU), oval = c => c.ellipse(0, 0, 0.99, 0.66, 0, 0, TAU);
const escudo = c => { c.moveTo(-0.82, -0.86); c.quadraticCurveTo(0, -1.04, 0.82, -0.86); c.lineTo(0.8, 0.12); c.quadraticCurveTo(0.66, 0.72, 0, 0.99); c.quadraticCurveTo(-0.66, 0.72, -0.8, 0.12); c.closePath(); };
const lente = c => { c.moveTo(0, -1); c.quadraticCurveTo(1.2, 0, 0, 1); c.quadraticCurveTo(-1.2, 0, 0, -1); c.closePath(); };   // folha direita
const ponta = c => { c.moveTo(-0.9, -0.74); c.quadraticCurveTo(-0.92, -0.9, -0.76, -0.9); c.lineTo(0.76, -0.9); c.quadraticCurveTo(0.92, -0.9, 0.9, -0.74); c.lineTo(0.72, 0.36); c.lineTo(0, 0.98); c.lineTo(-0.72, 0.36); c.closePath(); };
const hexa = c => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.98, Math.sin(a) * 0.98); } c.closePath(); };
const barra = c => { c.moveTo(-0.99, -0.3); c.lineTo(0.84, -0.3); c.lineTo(0.99, 0.3); c.lineTo(-0.84, 0.3); c.closePath(); };

// id: { nome, cor (do campo), aro, forma, risca(c, claro): o desenho por cima do campo }
const DESENHO = {
  imbondeiro: { cor: '#1f3d2c', aro: '#d9d7cf', forma: roda, risca(c, m) { c.fillStyle = m; c.beginPath(); c.moveTo(-0.3, 0.68); c.quadraticCurveTo(-0.14, 0.2, -0.2, -0.06); c.lineTo(-0.62, -0.36); c.lineTo(-0.56, -0.45); c.lineTo(-0.2, -0.24); c.lineTo(-0.26, -0.62); c.lineTo(-0.15, -0.64); c.lineTo(-0.05, -0.28); c.lineTo(0.06, -0.68); c.lineTo(0.17, -0.64); c.lineTo(0.16, -0.24); c.lineTo(0.56, -0.47); c.lineTo(0.62, -0.38); c.lineTo(0.2, -0.05); c.quadraticCurveTo(0.14, 0.2, 0.3, 0.68); c.closePath(); c.fill(); for (const [x, y, r] of [[-0.6, -0.42, 0.13], [-0.2, -0.64, 0.14], [0.13, -0.68, 0.13], [0.6, -0.44, 0.13]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } } },
  palanca: { cor: '#14161b', aro: '#e6e4dd', forma: ponta, risca(c, m) { c.strokeStyle = m; c.fillStyle = m; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.05, 0.02); c.bezierCurveTo(s * 0.16, -0.5, s * 0.36, -0.74, s * 0.66, -0.7); c.bezierCurveTo(s * 0.42, -0.6, s * 0.32, -0.36, s * 0.21, 0.04); c.closePath(); c.fill(); c.beginPath(); c.moveTo(s * 0.2, 0.06); c.lineTo(s * 0.54, 0.0); c.lineTo(s * 0.24, 0.2); c.closePath(); c.fill(); } caminho(c, [[-0.22, 0.04], [0.22, 0.04], [0.17, 0.34], [0.09, 0.68], [-0.09, 0.68], [-0.17, 0.34]]); c.fill(); c.fillStyle = '#14161b'; caminho(c, [[0, 0.1], [0.07, 0.3], [0, 0.5], [-0.07, 0.3]]); c.fill(); } },
  mucua: { cor: '#c8481f', aro: '#e8e5dc', forma: roda, risca(c, m) { c.save(); c.rotate(-0.5); c.fillStyle = m; c.beginPath(); c.ellipse(0, 0.04, 0.36, 0.64, 0, 0, TAU); c.fill(); c.strokeStyle = m; c.lineWidth = 0.12; c.beginPath(); c.moveTo(0, -0.58); c.lineTo(0, -0.86); c.stroke(); c.strokeStyle = '#c8481f'; c.lineWidth = 0.07; for (const x of [-0.13, 0.13]) { c.beginPath(); c.ellipse(0, 0.04, Math.abs(x), 0.6, 0, x < 0 ? TAU / 4 : -TAU / 4, x < 0 ? TAU * 0.75 : TAU / 4); c.stroke(); } c.restore(); } },
  garroa: { cor: '#b4181c', aro: '#ececec', forma: escudo, risca(c, m) { c.fillStyle = m; for (const [y, x0, x1, h] of [[-0.5, -0.5, 0.62, 0.17], [-0.16, -0.62, 0.42, 0.17], [0.18, -0.38, 0.5, 0.15], [0.48, -0.2, 0.26, 0.12]]) { c.beginPath(); c.moveTo(x0, y + h); c.quadraticCurveTo((x0 + x1) / 2, y - 0.12, x1, y - 0.05); c.quadraticCurveTo((x0 + x1) / 2, y + h * 0.5, x0, y + h); c.fill(); } } },
  bessangana: { cor: '#23406e', aro: '#e9dfc4', forma: lente, risca(c, m) { c.strokeStyle = m; c.lineWidth = 0.11; c.lineCap = 'round'; for (const y of [-0.24, 0.04, 0.32]) { const w = 0.46 - Math.abs(y - 0.04) * 0.5; c.beginPath(); c.moveTo(-w, y); c.bezierCurveTo(-w * 0.5, y - 0.24, -w * 0.2, y + 0.24, 0, y); c.bezierCurveTo(w * 0.2, y - 0.24, w * 0.5, y + 0.24, w, y); c.stroke(); } c.fillStyle = m; c.beginPath(); c.arc(0, -0.58, 0.09, 0, TAU); c.fill(); } },
  sobado: { cor: '#0d1322', aro: '#d8b45c', forma: roda, risca(c) { c.fillStyle = '#e6c878'; c.fillRect(-0.06, -0.42, 0.12, 1.12); c.beginPath(); c.arc(0, -0.5, 0.2, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.12, -0.2); c.quadraticCurveTo(s * 0.62, -0.16, s * 0.56, 0.42); c.quadraticCurveTo(s * 0.34, 0.08, s * 0.12, 0.02); c.closePath(); c.fill(); } c.fillRect(-0.24, 0.6, 0.48, 0.1); } },
  pacaca: { cor: '#5a1d14', aro: '#dcdad2', forma: hexa, risca(c, m) { c.fillStyle = m; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -0.3); c.quadraticCurveTo(s * 0.5, -0.36, s * 0.66, -0.02); c.quadraticCurveTo(s * 0.82, -0.36, s * 0.56, -0.6); c.quadraticCurveTo(s * 0.74, -0.2, s * 0.3, -0.12); c.lineTo(0, -0.06); c.closePath(); c.fill(); } caminho(c, [[-0.26, -0.12], [0.26, -0.12], [0.2, 0.34], [0.12, 0.62], [-0.12, 0.62], [-0.2, 0.34]]); c.fill(); c.fillStyle = '#5a1d14'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.11, 0.08, 0.05, 0, TAU); c.arc(s * 0.055, 0.5, 0.035, 0, TAU); c.fill(); } } },
  balaio: { cor: '#1f6f74', aro: '#e9e7df', forma: roda, risca(c, m) { c.save(); c.beginPath(); c.arc(0, 0, 0.76, 0, TAU); c.clip(); c.strokeStyle = m; c.lineWidth = 0.13; for (let k = -3; k < 4; k++) { c.beginPath(); c.moveTo(-0.9, k * 0.32 + 0.2); c.lineTo(-0.45, k * 0.32 - 0.12); c.lineTo(0, k * 0.32 + 0.2); c.lineTo(0.45, k * 0.32 - 0.12); c.lineTo(0.9, k * 0.32 + 0.2); c.stroke(); } c.restore(); } },
  girafa: { cor: '#e0a63a', aro: '#4a2a12', forma: oval, risca(c) { c.fillStyle = '#6b3514'; for (const p of [[[-0.7, -0.1], [-0.46, -0.34], [-0.3, -0.12], [-0.42, 0.16], [-0.64, 0.14]], [[-0.34, -0.4], [-0.02, -0.46], [0.04, -0.18], [-0.2, -0.1]], [[-0.28, 0.02], [0.02, -0.08], [0.1, 0.24], [-0.1, 0.42], [-0.32, 0.28]], [[0.14, -0.42], [0.42, -0.34], [0.36, -0.06], [0.14, -0.1]], [[0.2, 0.04], [0.42, 0.02], [0.52, 0.26], [0.22, 0.38]], [[0.52, -0.22], [0.74, -0.04], [0.62, 0.14], [0.48, -0.02]]]) { caminho(c, p); c.fill(); } } },
  cacusso: { cor: '#f0ede4', aro: '#2e6f9a', forma: oval, risca(c) { c.fillStyle = '#2e6f9a'; c.beginPath(); c.moveTo(-0.66, 0.02); c.quadraticCurveTo(-0.2, -0.46, 0.3, -0.04); c.lineTo(0.64, -0.3); c.lineTo(0.56, 0.02); c.lineTo(0.64, 0.32); c.lineTo(0.3, 0.08); c.quadraticCurveTo(-0.2, 0.46, -0.66, 0.02); c.fill(); c.fillStyle = '#f0ede4'; c.beginPath(); c.arc(-0.38, -0.04, 0.06, 0, TAU); c.fill(); c.strokeStyle = '#f0ede4'; c.lineWidth = 0.05; c.beginPath(); c.arc(-0.42, 0.02, 0.24, -0.9, 0.9); c.stroke(); } },
  jindungo: { cor: '#17171a', aro: '#e8e8e8', forma: escudo, risca(c) { c.fillStyle = '#e02a1c'; c.beginPath(); c.moveTo(-0.34, -0.42); c.bezierCurveTo(0.28, -0.6, 0.62, -0.1, 0.3, 0.72); c.bezierCurveTo(0.24, 0.2, 0.02, 0.06, -0.3, -0.06); c.quadraticCurveTo(-0.5, -0.28, -0.34, -0.42); c.fill(); c.strokeStyle = '#4fae3a'; c.lineWidth = 0.12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.34, -0.36); c.quadraticCurveTo(-0.46, -0.6, -0.28, -0.72); c.stroke(); } },
  mabanga: { cor: '#e8c79a', aro: '#7a3f22', forma: roda, risca(c) { c.strokeStyle = '#7a3f22'; c.lineCap = 'round'; for (let k = -3; k <= 3; k++) { const a = k * 0.3; c.lineWidth = 0.11 - Math.abs(k) * 0.012; c.beginPath(); c.moveTo(0, 0.52); c.quadraticCurveTo(Math.sin(a) * 0.55, 0, Math.sin(a) * 0.84, 0.5 - Math.cos(a) * 1.02); c.stroke(); } c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.2, 0.56); c.lineTo(0.2, 0.56); c.stroke(); } },
  candengue: { cor: '#1ea38b', aro: '#f1f4f0', forma: roda, risca(c, m) { c.fillStyle = m; caminho(c, [[0.1, -0.74], [0.5, -0.24], [0.02, 0.2], [-0.34, -0.36]]); c.fill(); c.strokeStyle = '#1ea38b'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.1, -0.74); c.lineTo(0.02, 0.2); c.moveTo(-0.34, -0.36); c.lineTo(0.5, -0.24); c.stroke(); c.strokeStyle = m; c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.02, 0.2); c.bezierCurveTo(-0.34, 0.34, 0.2, 0.52, -0.22, 0.76); c.stroke(); } },
  // Duas cabeças e dois braços que se cruzam: um abraço
  kandandu: { cor: '#7a1c2b', aro: '#e6e4dd', forma: roda, risca(c, m) { c.fillStyle = c.strokeStyle = m; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.3, -0.4, 0.2, 0, TAU); c.fill(); } c.lineWidth = 0.21; c.beginPath(); c.moveTo(0.62, 0.02); c.bezierCurveTo(0.3, -0.16, -0.16, 0.06, -0.52, 0.46); c.stroke(); c.strokeStyle = '#7a1c2b'; c.lineWidth = 0.34; c.beginPath(); c.moveTo(-0.3, 0.03); c.bezierCurveTo(0.0, 0.06, 0.2, 0.2, 0.36, 0.36); c.stroke(); c.strokeStyle = m; c.lineWidth = 0.21; c.beginPath(); c.moveTo(-0.62, 0.02); c.bezierCurveTo(-0.3, -0.16, 0.16, 0.06, 0.52, 0.46); c.stroke(); } },
  quissange: { cor: '#2b2f36', aro: '#dfe1e3', forma: barra, risca(c, m) { c.fillStyle = m; const h = [0.22, 0.3, 0.38, 0.44, 0.38, 0.3, 0.22]; h.forEach((k, i) => c.fillRect(-0.56 + i * 0.17, -0.22, 0.1, k)); } },
};

export const MARCAS = [
  { id: 'imbondeiro', nome: 'Imbondeiro', origem: 'Do Lubango, a montar jipes para as picadas do Sul.', lema: 'Raiz funda, roda alta.', cores: ['#c9c4b4', '#4d5a3c', '#8a6b45', '#20262b', '#d8d6d0', '#7a1f1a'] },
  { id: 'palanca', nome: 'Palanca', origem: 'De Malanje: jipes que entram na mata e no casamento.', lema: 'Cabeça erguida.', cores: ['#101216', '#e6e2d8', '#3b4148', '#5a2027', '#1f3346', '#8d8a82'] },
  { id: 'mucua', nome: 'Múcua', origem: 'Do Cazenga: carros pequenos que uma família pode pagar.', lema: 'Pequeno, doce e rijo.', cores: ['#d9641e', '#e6e2d8', '#2f7f86', '#b3231c', '#e0b030', '#7d8287'] },
  { id: 'garroa', nome: 'Garroa', origem: 'Tem o nome do vento de areia do Namibe.', lema: 'Quando se ouve, já passou.', cores: ['#d9531e', '#e0a530', '#0b6f86', '#b01818', '#e8e6e0', '#17181b'] },
  { id: 'bessangana', nome: 'Bessangana', origem: 'Berlinas elegantes dos anos setenta. Quem tem uma não a vende.', lema: 'Com classe se envelhece.', cores: ['#8fa7b3', '#d8cfae', '#6e8f6a', '#a63a2a', '#e6e2d8', '#2e4a66'] },
  { id: 'sobado', nome: 'Sobado', origem: 'Do Huambo: carros de cerimónia, feitos um a um.', lema: 'Chega sem pressa.', cores: ['#0c0d10', '#1a2230', '#3a3d40', '#d8d6d0', '#3b1518'] },
  { id: 'pacaca', nome: 'Pacaça', origem: 'Pôs os primeiros camiões na estrada de Catete.', lema: 'Puxa até ao fim.', cores: ['#b5321f', '#e6e2d8', '#d99a1e', '#25507a', '#2f5d3a'] },
  { id: 'balaio', nome: 'Balaio', origem: 'Cooperativa de Viana: a carrinha pensada para quem vai dentro.', lema: 'Cabe sempre mais um.', cores: ['#e6e2d8', '#d8d6d0', '#a9a497', '#25507a', '#7d8287'] },
  { id: 'girafa', nome: 'Girafa', origem: 'Faz maximbombos em Benguela há muitos anos.', lema: 'Vê a cidade de cima.', cores: ['#e6b33a', '#2f7f86', '#e6e2d8', '#b5321f'] },
  { id: 'cacusso', nome: 'Cacusso', origem: 'Uma equipa do Bengo cortou um carro ao meio e gostou.', lema: 'Passa entre os outros.', cores: ['#8cc7c4', '#f0d060', '#e6e2d8', '#d9532e', '#a7c36a'] },
  { id: 'jindungo', nome: 'Jindungo', origem: 'Oficina do Rangel: entram carros calmos, saem a arder.', lema: 'Pouco chega.', cores: ['#e8e6e0', '#1d5fbf', '#f2c21a', '#17181b', '#d2201c', '#5c2f8a'] },
  { id: 'mabanga', nome: 'Mabanga', origem: 'Feito na Ilha para andar na areia, com o motor atrás.', lema: 'Sapatos ficam em casa.', cores: ['#e6772e', '#2fa39a', '#f0d060', '#e6e2d8'] },
  { id: 'candengue', nome: 'Candengue', origem: 'Estudantes do Kilamba puseram baterias num carro.', lema: 'Silêncio, que ele vai.', cores: ['#e9eeec', '#1ea38b', '#3a4650', '#8fb7d6', '#d8d6d0'] },
  { id: 'kandandu', nome: 'Kandandu', origem: 'Chegou de navio e ficou em todas as bandas.', lema: 'Cabe na família.', cores: ['#e6e2d8', '#c9ccce', '#b9ab8c', '#24473a', '#6a1c22', '#21324f', '#8d9196'] },
  { id: 'quissange', nome: 'Quissange', origem: 'A berlina que toda a gente conhece.', lema: 'Toca sempre certo.', cores: ['#d8d6d0', '#16181b', '#7d8287', '#8c1d18', '#1f3f66', '#a9a497'] },
];
export const marcaDe = id => MARCAS.find(m => m.id === id);

// ---------- Táxis de aplicativo ----------
// Nomes inventados, como os dos carros. Para os trocar (com autorização de quem for dono da marca) basta mexer aqui: o telemóvel, as
// falas, a fita da viagem e os autocolantes das portas lêem tudo deste sítio. base e km: preço em Kz de quem se senta e de cada metro.
// Os dois hipermercados: muda-se aqui o nome, e muda no letreiro, no mapa e nas conversas
export const HIPER = { kilamba: 'Hiper Kitanda', novavida: 'Hiper Cacimbo' };
export const APPS = {
  bazei: { nome: 'Bazei', lema: 'Pediste, bazaste.', cor: '#f2c21a', tinta: '#14161a', base: 300, km: 0.75, porta: 'a:bazei', classes: [
    { id: 'eco', nome: 'Económico', desc: 'Carro pequeno, conversa grande', k: 1, carros: ['salto', 'salto', 'malinha', 'hatch'] }, { id: 'conf', nome: 'Conforto', desc: 'Mais espaço para pernas e sacos', k: 1.5, carros: ['sedan', 'cubico'] },
  ] },
  vemso: { nome: 'VemSó', lema: 'O resto é connosco.', cor: '#1ea38b', tinta: '#f6f4ec', base: 250, km: 0.8, porta: 'a:vemso', classes: [
    { id: 'mota', nome: 'Mota com piloto', desc: 'Passa onde os carros não passam. Leva capacete', k: 0.7, mota: true, carros: [] }, { id: 'eco', nome: 'Económico', desc: 'O mais pedido na tua zona', k: 1, carros: ['salto', 'malinha', 'vizinho'] }, { id: 'conf', nome: 'Conforto', desc: 'Berlina ou carrinha, com ar condicionado', k: 1.5, carros: ['sedan', 'cubico', 'break'] },
  ] },
};

// Desenha o emblema num canvas. claro: tom do metal; semCampo: só o desenho, para fundos escuros de menu
export function desenhaEmblema(c, id, x, y, r, { claro, semCampo = false } = {}) {
  const d = DESENHO[id]; if (!d) return; const m = claro || d.aro; c.save(); c.translate(x, y); c.scale(r, r); if (!semCampo) placa(c, d.forma, d.cor, m); d.risca(c, m); c.restore();
}
const urls = new Map();
// Imagem para os menus (HTML): uma vez por marca e tamanho
export function emblemaURL(id, px = 96) { const k = id + px; if (!urls.has(k)) { const cv = document.createElement('canvas'); cv.width = cv.height = px; desenhaEmblema(cv.getContext('2d'), id, px / 2, px / 2, px * 0.48); urls.set(k, cv.toDataURL('image/png')); } return urls.get(k); }

// Preços em kwanzas do jogo. Uma corrida paga 5 a 20 mil: se a economia mudar, mexe só aqui
export const ESCALA_PRECO = 1;
const m = (tipo, marca, nome, classe, preco, lugares, vmax, desc, o = {}) => ({ tipo, marca, nome, classe, preco: Math.round(preco * ESCALA_PRECO), lugares, vmax, desc, ...o });

// venda: aparece no stand; servico: carro de serviço, não se compra; velho: usado, com ferrugem e histórias
export const MODELOS = [
  m('mini', 'cacusso', 'Três Portas', 'citadino', 38000, 4, 150, 'Estaciona onde os outros nem travam.', { venda: 1 }),
  m('hatch', 'mucua', '1.2', 'citadino', 46000, 5, 168, 'O carro de toda a gente: gasta pouco e repara-se em qualquer esquina.', { venda: 1 }),
  m('hatchv', 'mucua', '1000', 'citadino', 14000, 4, 132, 'Já deu três voltas ao conta-quilómetros. Pega de empurrão.', { venda: 1, velho: 1 }),
  m('salto', 'mucua', 'Salto Alto', 'citadino', 44000, 5, 146, 'Pequeno, alto e poupado. Bom para táxi de aplicativo.', { venda: 1 }),
  m('esperto', 'mucua', 'Ligeiro', 'citadino', 58000, 5, 172, 'Pequeno, despachado e poupado. Metade da cidade quer um.', { venda: 1 }),
  m('malinha', 'mucua', 'Malinha', 'berlina', 52000, 5, 166, 'O Ligeiro com mala atrás: cabe a botija e o saco de arroz.', { venda: 1 }),
  m('cabrito', 'imbondeiro', 'Cabrito', 'todo-o-terreno', 96000, 4, 146, 'Pequeno e quadrado: sobe onde os outros ficam a olhar.', { venda: 1 }),
  m('vizinho', 'kandandu', 'Vizinho', 'citadino', 17000, 5, 156, 'Há um em cada rua, e o do lado empresta a bateria.', { venda: 1, velho: 1 }),
  m('bolinha', 'kandandu', 'Bolinha', 'berlina', 26000, 5, 172, 'A berlina que nunca morre: muda de dono e de cor, mas pega.', { venda: 1, velho: 1 }),
  m('cubico', 'kandandu', 'Cubico', 'transporte', 58000, 8, 164, 'Uma casa com rodas: três filas e lugar para o panelão.', { venda: 1 }),
  m('ceu', 'cacusso', 'Céu Aberto', 'citadino', 64000, 4, 160, 'O pequeno de capota de pano. Com sol, é o maior da rua.', { venda: 1 }),
  m('electrico', 'candengue', 'Faísca', 'citadino', 98000, 5, 158, 'Não faz barulho nenhum, arranca bem e carrega em casa.', { venda: 1 }),
  m('sedan', 'quissange', 'S', 'berlina', 72000, 5, 205, 'Berlina de família, sem segredos.', { venda: 1 }),
  m('break', 'quissange', 'Família', 'berlina', 79000, 5, 194, 'Berlina com casa atrás: compras, primos e geleira.', { venda: 1 }),
  m('kota', 'bessangana', '1600', 'berlina', 24000, 5, 152, 'A berlina do kota: cromados e buzina que impõe respeito.', { venda: 1, velho: 1 }),
  m('cupe', 'bessangana', 'Cupê', 'desportivo', 68000, 4, 186, 'Duas portas e traseira solta. Clássico de domingo.', { venda: 1, velho: 1 }),
  m('domingo', 'bessangana', 'Domingo', 'desportivo', 96000, 4, 178, 'Descapotável de outros tempos. A Marginal toda olha.', { venda: 1, velho: 1 }),
  m('executivo', 'sobado', 'Executivo', 'berlina', 260000, 5, 245, 'Berlina de executivo: anda muito e fala baixo.', { venda: 1 }),
  m('limusina', 'sobado', 'Comitiva', 'luxo', 620000, 8, 212, 'Seis metros e meio de cerimónia.', { venda: 1 }),
  m('taxi', 'quissange', 'Praça', 'serviço', 64000, 5, 184, 'Táxi personalizado: ar condicionado e troco certo.', { venda: 1 }),
  m('candongo', 'balaio', '15', 'transporte', 52000, 15, 142, 'O azul e branco: quinze lugares e frase no vidro.', { venda: 1 }),
  m('candongonovo', 'balaio', '15 Nova', 'transporte', 118000, 15, 156, 'O azul e branco novo: tecto alto e o aperto de sempre.', { venda: 1 }),
  m('furgao', 'balaio', 'Carga', 'trabalho', 84000, 3, 152, 'Furgão para mudanças, pão e tudo o que teme a chuva.', { venda: 1 }),
  m('ambulancia', 'balaio', 'Socorro', 'serviço', 0, 4, 172, 'Ambulância. Quando a ouvires, encosta.', { servico: 1 }),
  m('valores', 'pacaca', 'Cofre', 'serviço', 0, 4, 128, 'Carrinha de valores do Banco da Baía. Pesada.', { servico: 1 }),
  m('jipe', 'imbondeiro', 'Mata', 'todo-o-terreno', 88000, 5, 138, 'Caixa quadrada e pneu às costas. Não conhece buraco.', { venda: 1, velho: 1 }),
  m('crossover', 'palanca', 'Cria', 'jipe', 124000, 5, 192, 'Altura de jipe, consumo de carro.', { venda: 1 }),
  m('planalto', 'kandandu', 'Planalto', 'jipe', 168000, 7, 186, 'O jipe do chefe e da igreja: sete lugares e respeito nas picadas.', { venda: 1 }),
  m('suv', 'palanca', 'X', 'jipe', 210000, 7, 218, 'O jipe de Talatona: sete lugares e tracção às quatro.', { venda: 1 }),
  m('suvluxo', 'palanca', 'Real', 'luxo', 480000, 7, 232, 'Couro, madeira e três toneladas.', { venda: 1 }),
  m('pickup', 'imbondeiro', '4x4', 'carrinha', 132000, 5, 178, 'Cabina dupla: leva a família, a mota e o frigorífico.', { venda: 1 }),
  m('pickups', 'imbondeiro', 'Lavra', 'carrinha', 61000, 2, 154, 'Cabina simples, caixa comprida. Vai à lavra e volta com bombó.', { venda: 1, velho: 1 }),
  m('camiao', 'pacaca', 'Caixa', 'pesado', 240000, 3, 118, 'Camião de caixa fechada: abastece a cidade de madrugada.', { venda: 1 }),
  m('contentor', 'pacaca', 'Porto', 'pesado', 280000, 2, 108, 'Leva contentores do porto a Viana, com calma.', { servico: 1 }),
  m('basculante', 'pacaca', 'Pedreira', 'pesado', 260000, 2, 104, 'Basculante de obra. Atrás dele, fecha o vidro.', { servico: 1 }),
  m('cisterna', 'pacaca', 'Cisterna', 'pesado', 230000, 2, 102, 'Leva água de casa em casa. Curvas devagar.', { servico: 1 }),
  m('lixo', 'pacaca', 'Limpeza', 'pesado', 0, 3, 98, 'Camião da limpeza. Passa de noite e merece um obrigado.', { servico: 1 }),
  m('reboque', 'pacaca', 'Reboque', 'pesado', 190000, 3, 122, 'Plataforma com guincho. Aparece quando o dia corre mal.', { servico: 1 }),
  m('bombeiros', 'pacaca', 'Bombeiros', 'serviço', 0, 6, 132, 'Autotanque dos bombeiros: escada, mangueira e água.', { servico: 1 }),
  m('autocarro', 'girafa', 'Urbano', 'transporte', 0, 80, 96, 'O maximbombo da linha. Pára em todas.', { servico: 1 }),
  m('minibus', 'girafa', 'Bairro', 'transporte', 176000, 28, 118, 'Meio autocarro, para ruas onde o grande não vira.', { venda: 1 }),
  m('policia', 'quissange', 'Patrulha', 'serviço', 0, 5, 232, 'Berlina da polícia, com motor fora do catálogo.', { servico: 1 }),
  m('policiaSUV', 'palanca', 'Patrulha', 'serviço', 0, 7, 224, 'Jipe pesado da polícia. Não gosta que lhe batam.', { servico: 1 }),
  m('sport', 'garroa', 'Vento GT', 'desportivo', 540000, 2, 288, 'Desportivo de estrada, nervoso de traseira.', { venda: 1 }),
  m('super', 'garroa', 'Ventania', 'desportivo', 1400000, 2, 342, 'O mais rápido da cidade. Só na estrada larga.', { venda: 1 }),
  m('brisa', 'garroa', 'Brisa', 'desportivo', 420000, 2, 266, 'Dois lugares, capota eléctrica e cabelo ao vento.', { venda: 1 }),
  m('rua', 'jindungo', 'Turbo', 'desportivo', 310000, 4, 262, 'Carro de rua afinado: turbo, asa e néon.', { venda: 1 }),
  m('buggy', 'mabanga', 'Praia', 'praia', 57000, 2, 146, 'Tubos, dois bancos e pneus de areia. Leva óculos.', { venda: 1 }),
  m('kalandula', 'sobado', 'Kalandula GT', 'desportivo', 640000, 4, 306, 'Capô comprido e queda de água até à traseira. Nome de quedas, e cai bem.', { venda: 1 }),
  m('restinga', 'sobado', 'Restinga', 'desportivo', 720000, 4, 294, 'Quatro lugares e capota de pano. Para andar devagar e ser visto.', { venda: 1 }),
  m('trovoada', 'garroa', 'Trovoada', 'desportivo', 2400000, 2, 372, 'Ouve-se antes de se ver. Há três no país inteiro.', { venda: 1 }),
  m('batuque', 'bessangana', 'Batuque', 'desportivo', 290000, 4, 268, 'Motor à frente, tracção atrás e muito barulho pelo meio.', { venda: 1 }),
  m('fortaleza', 'sobado', 'Fortaleza', 'luxo', 780000, 5, 222, 'Quadrado como um cofre e quase tão caro.', { venda: 1 }),
  m('negra', 'palanca', 'Negra', 'luxo', 540000, 5, 276, 'Jipe com linha de cupê: alto para o buraco, baixo para a inveja.', { venda: 1 }),
  m('raio', 'candengue', 'Raio', 'desportivo', 380000, 5, 258, 'Eléctrico de quatro portas. Arranca antes de dizeres «já».', { venda: 1 }),
  m('bravo', 'imbondeiro', 'Bravo', 'carrinha', 330000, 5, 198, 'Carrinha de pneu alto e guarda-lama largo. Salta dunas e passeios.', { venda: 1 }),
  m('kart', 'jindungo', 'Kart', 'pista', 0, 1, 112, 'Rente ao chão e sem cinto de sobra. Só no autódromo.', { servico: 1 }),
  m('monolugar', 'garroa', 'Monolugar', 'pista', 0, 1, 304, 'Rodas de fora, asas e um lugar. Só no autódromo.', { servico: 1 }),
];
export const modeloDe = tipo => MODELOS.find(q => q.tipo === tipo);
// Nome por extenso: «Garroa Vento GT». Os carros de serviço dizem o que são
export const nomeDe = tipo => { const q = modeloDe(tipo); return q ? `${marcaDe(q.marca).nome} ${q.nome}` : 'Carro'; };
