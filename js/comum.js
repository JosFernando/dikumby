// O que é igual para toda a gente nas cidades da internet: as horas, o dia da semana, o tempo que faz, os semáforos, as faltas de luz, as
// regras que quem gere o jogo pôs e os acontecimentos marcados. Nada disto passa de uns para os outros: cada jogo faz as mesmas contas a
// partir do relógio do sítio, e por isso acontece tudo no mesmo segundo para todos. A solo, cada cidade tem o seu relógio.
import { DIA_SEG, horaDe, segDe } from './horas.js';
import { PLACES, zona } from './mapa.js';
import { poeFeias } from './perfil/quem.js';
import { COM_SITIO, FEITIOS, MODOS, NORMAL, PAGAM, QUANTOS, REGRAS, TEMPOS, certa, doModo } from './regras.js';
export { FEITIOS, REGRAS, TEMPOS };

// Um número ao acaso (de 0 a 1) que é sempre o mesmo para o mesmo par: é assim que todos tiram a mesma sorte sem falarem uns com os outros
export const acaso = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
// O mesmo para um texto (o nome de um acontecimento): dá um número inteiro
export const cifra = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };

// ---------- O que vem do sítio é só dados: listas fechadas e limites ----------
const N = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null;
// ---------- A passagem de ano ----------
// É sempre no mesmo sítio, em frente ao palco da Marginal. A meia-noite fica q minutos antes do fim (e nunca logo a seguir ao princípio):
// assim serve tanto para a noite de 31 de Dezembro como para um ensaio de poucos minutos em qualquer dia
const HORA = 36e5; export const ANO = { x: -355.5, z: 74.5 };
export const badalada = e => Math.max(e.t0 + 15000, e.t1 - e.q * 6e4);
// O ano que entra: o que tem o Janeiro mais perto da meia-noite da festa
export const anoNovo = e => new Date(badalada(e) + HORA + 183 * 864e5).getUTCFullYear();
// A que há sem ninguém a marcar: das 23h30 de 31 de Dezembro à meia-hora de 1 de Janeiro, hora de Luanda
export const datas = T => {
  const L = [], y = new Date(T + HORA).getUTCFullYear(), P = k => ({ x: PLACES[k].x, z: PLACES[k].z }); for (const a of [y - 1, y]) { const m = Date.UTC(a, 11, 31, 23); if (m + 18e5 > T) L.push({ i: 'anonovo' + (a + 1), k: 'ano', t0: m - 18e5, t1: m + 18e5, n: '', auto: true, x: ANO.x, z: ANO.z, q: 30, kz: a + 1 }); }
  /* os anos de Luanda (25 de Janeiro) e a Dipanda (11 de Novembro). h: a hora de Luanda a que começa; d: quanto dura, em minutos */ const D = (a, mes, dia, h, d, i, o) => { const t0 = Date.UTC(a, mes, dia, h - 1), t1 = t0 + d * 6e4; if (t1 > T) L.push(comSitio({ i: i + a, t0, t1, auto: true, x: null, z: null, q: 1, kz: PAGAM[o.k], ...o })); };
  for (const a of [y, y + 1]) { D(a, 0, 25, 18, 60, 'luanda', { k: 'buzio', n: `${a - 1576} anos de Luanda`, q: 8, kz: 10000, ...P('fortaleza') }); D(a, 0, 25, 19, 45, 'farraluanda', { k: 'festa', n: 'Farra dos anos de Luanda', ...P('mutamba') }); D(a, 10, 11, 16, 45, 'dipanda', { k: 'corrida', n: 'Corrida da Dipanda', q: 2, kz: 6000, ...P('marginal') }); D(a, 10, 11, 17, 90, 'farradipanda', { k: 'festa', n: 'Festa da Dipanda', ...P('independencia') }); }
  return L;
};

// Sem sítio marcado, calha-lhes um, o mesmo para todos
// O búzio dourado não diz onde está: o sítio vai à parte (sx, sz), e quem mostra acontecimentos só vê que é em toda a cidade
export const BAIA = { x: -604, z: -60 };
// Os que são sempre no mesmo sítio
export const FIXOS = { kalema: BAIA, mare: { x: 313, z: -553 }, infiltrado: { x: -338, z: -20 }, festao: { x: -355.5, z: 74.5 }, carnaval: { x: -340, z: 74 } };
export const comSitio = e => { if (e.k === 'ano') return { ...e, x: ANO.x, z: ANO.z }; if (FIXOS[e.k]) return { ...e, ...FIXOS[e.k] }; if (!COM_SITIO.includes(e.k)) return e; const p = Number.isFinite(e.x) ? e : Number.isFinite(e.sx) ? { x: e.sx, z: e.sz } : daSorte(acaso(cifra(e.i), 5)); return e.k === 'buzio' ? { ...e, x: null, z: null, sx: p.x, sz: p.z } : p === e ? e : { ...e, x: p.x, z: p.z }; };
const evento = e => { if (!e || typeof e !== 'object' || !FEITIOS.includes(e.k) || typeof e.i !== 'string' || !/^[a-z0-9]{4,20}$/.test(e.i)) return null; const t0 = N(e.t0, 1.6e12, 4e12), t1 = N(e.t1, 1.6e12, 4e12); if (!t0 || !t1 || t1 <= t0) return null; const R = e.k === 'modo' ? doModo(e.R) : null; if (e.k === 'modo' && !R) return null; return { i: e.i, k: e.k, t0, t1, n: typeof e.n === 'string' ? e.n.replace(/[\p{C}\u2028\u2029]/gu, ' ').slice(0, 60) : '', x: N(e.x, -960, 1600), z: N(e.z, -1040, 1520), q: N(e.q, 1, 30) || QUANTOS[e.k]?.[2] || 12, kz: N(e.kz, 0, 100000) || 0, ...(e.k === 'buzio' && typeof e.d === 'string' && e.d && { d: e.d.replace(/[\p{C}\u2028\u2029]/gu, ' ').slice(0, 90) }), ...(R && { R }) }; };

// ---------- Acontecimentos que a cidade marca sozinha ----------
// Três em cada hora, de oito minutos, aos 5, aos 25 e aos 45, por uma ordem que muda de hora para hora: um de apanhar dinheiro (a caça ou a
// chuva de kumbu, a carrinha furada, as malas perdidas), um para a cidade toda (ganhos a dobrar ou um modo especial) e um ponto de encontro
// (festa, corrida, penáltis na rua, ou um dos cinco grandes), num sítio público. De cada grupo saem todos antes de algum se repetir. É mais uma conta igual para
// todos: não vem de lado nenhum. Se quem gere o jogo tiver marcado coisa parecida para essa altura, ou se tiver posto a regra auto a 0, não há
export const SITIOS = ['marginal', 'ilha', 'mutamba', 'ginga', 'mercado', 'coqueiros', 'chicala', 'samba', 'catambor', 'independencia', 'cidadela', 'congolenses', 'saopaulo', 'sambizanga', 'hoji', 'cazenga', 'rangel', 'viana', 'zango', 'cacuaco', 'talatona', 'camama', 'kilamba', 'bita', 'benfica'];
const CICLO = 1200, DURA = 480, ORDENS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], daSorte = n => PLACES[SITIOS[Math.floor(n * SITIOS.length)]];
// Até NOVO valem as contas antigas: quem ainda tiver a página velha aberta tem de ver o mesmo que os outros
const NOVO = Date.UTC(2026, 11, 27, 5), ANTES = [['cabaz', 'chuva'], ['dobro', 'modo'], ['festa', 'corrida']], DEPOIS = [['cabaz', 'chuva', 'carrinha', 'mala'], ['dobro', 'modo', 'modo'], ['festa', 'corrida', 'bola']];
const NOVO2 = Date.UTC(2026, 11, 29, 6), SOZINHOS = [['cabaz', 'camiao', 'chuva', 'quente', 'carrinha', 'buzio', 'mala'], ['dobro', 'modo', 'modo', 'modo'], ['festa', 'meta', 'corrida', 'kalema', 'bola', 'procurado']];
const NOVO3 = Date.UTC(2026, 11, 31, 7), COMGRANDES = [SOZINHOS[0], SOZINHOS[1], [...SOZINHOS[2], 'mare', 'infiltrado', 'geradores', 'festao', 'carnaval']];
// O que sai do grupo g na hora h: um baralho por cada volta, e o primeiro de uma volta nunca é o último da anterior
const baralho = (g, b, S) => { const L = [...S[g]]; for (let i = L.length; i > 1;) { const j = Math.floor(acaso(b * 8 + i, 95 + g) * i--); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const saida = (g, h, S) => { const n = S[g].length, b = Math.floor(h / n), L = baralho(g, b, S); if (L[0] === baralho(g, b - 1, S)[n - 1]) [L[0], L[1]] = [L[1], L[0]]; return L[h % n]; };
export const automatico = k => {
  const h = Math.floor(k / 3), g = ORDENS[Math.floor(acaso(h, 91) * 6)][k % 3], t0 = (k * CICLO + 300) * 1000, novo = t0 >= NOVO, v = novo ? saida(g, h, t0 >= NOVO3 ? COMGRANDES : t0 >= NOVO2 ? SOZINHOS : DEPOIS) : ANTES[g][acaso(k, 93) < 0.5 ? 0 : 1], p = COM_SITIO.includes(v) ? daSorte(acaso(k, 92)) : null, m = v === 'modo' ? MODOS[Math.floor(acaso(k, 94) * (t0 >= NOVO2 ? MODOS.length : novo ? 10 : 4))] : null;
  return comSitio({ i: 'auti' + k.toString(36), k: v, t0, t1: t0 + DURA * 1000, n: m?.n || '', auto: true, x: p ? p.x : null, z: p ? p.z : null, q: QUANTOS[v]?.[2] || 12, kz: PAGAM[v] || 0, ...(m && { R: m.R }) });
};
// Como se chama cada um, no jogo e no painel. Quem marca pode dar-lhe outro nome
const CHAMA = { cabaz: 'Caça ao kumbu', chuva: 'Chuva de kumbu', festa: 'Festa de rua', corrida: 'Corrida de rua', modo: 'Modo especial', apagao: 'Falta de luz', carrinha: 'Carrinha furada', mala: 'Malas perdidas', bola: 'Penáltis na rua', ano: 'Passagem de ano', meta: 'Corrida relâmpago', buzio: 'Búzio dourado', quente: 'A mala quente', procurado: 'Procurado', camiao: 'Camião de dinheiro', kalema: 'A Grande Kalema', mare: 'O Chão é Maré', infiltrado: 'O Infiltrado', geradores: 'Apagão Total', festao: 'A Maior Festa da Banda', carnaval: 'Carnaval da Banda' };
export const titulo = e => e.n || (e.k === 'dobro' ? (e.kz === 2 ? 'Ganhos a dobrar' : `Ganhos ×${String(e.kz).replace('.', ',')}`) : CHAMA[e.k]);
const JUNTA = new Set([...COM_SITIO, 'chuva', 'procurado', ...Object.keys(FIXOS)]), palco = e => e.k === 'festao' || e.k === 'carnaval', /* o desfile e a festa grande são no mesmo sítio da passagem de ano: ficam longe dela */ tapa = (o, e) => (o.k === 'ano' && palco(e) && o.t0 - 27e5 < e.t1 && o.t1 + 6e5 > e.t0) || o.t0 < e.t1 && o.t1 > e.t0 && (o.k === e.k || o.k === 'ano' || (JUNTA.has(e.k) && JUNTA.has(o.k)) || (e.k === 'modo' && o.k === 'dobro'));
// O que está a decorrer e o que vem a seguir, por ordem. E: os marcados por alguém; T: que horas são, em milésimos; n: quantos dos outros se querem
export function programa(E, T, n = 2, sozinhos = true) { const L = E.filter(e => e.t1 > T), D = sozinhos ? datas(T).filter(d => d.t0 - T < 864e5 && !E.some(o => (o.k === 'ano' || o.k === d.k) && tapa(o, d))) : [], X = [...E, ...D]; L.push(...D); if (sozinhos) for (let k = Math.floor((T / 1000 - 300) / CICLO), m = 0; m < n; k++) { const e = automatico(k); if (e.t1 <= T) continue; m++; if (!X.some(o => tapa(o, e))) L.push(e); } return L.sort((a, b) => a.t0 - b.t0); }

export class Comum {
  constructor(g) { this.g = g; g.mundo = { ...NORMAL }; this.V = {}; this.tv = 0; this.tm = 0; this.desvio = 0; this.rtt = Infinity; this.tR = 0; this.R = {}; this.E = []; this.t = 0; this.sem = 0; this.prog = []; this.tp = 0; this.meus = []; }
  // Só nas cidades da internet, mesmo quando lá se anda sozinho. No Wi-Fi de casa manda quem chegou primeiro (js/rede.js)
  get on() { const r = this.g.rede; return !!(r?.on && r.ponte?.nuvem); }
  // Que horas são no sítio, em milésimos: o relógio deste aparelho, acertado pela resposta que veio mais depressa
  get agora() { return Date.now() + this.desvio; }
  get seg() { return this.agora / 1000; }
  // volta: quanto demorou o pedido a ir e vir. Uma mensagem sem isso só serve enquanto não houver melhor
  ouve(j, volta) {
    const T = N(j?.T, 1.6e12, 4e12), D = Date.now(); if (T && (volta === undefined ? this.rtt === Infinity : volta <= this.rtt || D - this.tR > 9e5)) { this.rtt = volta ?? 1e5; this.tR = D; this.desvio = T + (volta ?? 160) / 2 - D; }
    const V = j?.V; if (!V || typeof V !== 'object') return; const R = {}; for (const k in REGRAS) { const r = V.R?.[k], v = Array.isArray(r) ? certa(k, r[0]) : null; if (v !== null) R[k] = [v, N(r[1], 0, 4e12) || 0]; } this.R = R; this.E = (Array.isArray(V.E) ? V.E.slice(0, 16) : []).map(evento).filter(Boolean).map(comSitio).sort((a, b) => a.t0 - b.t0); poeFeias(V.P); this.tp = this.tv = 0;
  }
  // As que quem gere o jogo pôs, sem contar com os modos
  get fixas() { const T = this.agora, V = {}; for (const k in this.R) { const r = this.R[k]; if (!r[1] || r[1] > T) V[k] = r[0]; } return V; }
  // As regras que valem agora. Um modo marcado por alguém ganha a tudo (o último a começar); um que a cidade marcou sozinha perde para as fixas
  get postas() { const T = this.agora; if (Math.abs(T - this.tv) < 300) return this.V; this.tv = T; const V = {}, L = this.programa.filter(e => e.k === 'modo' && e.t0 <= T && e.t1 > T); for (const e of L) if (e.auto) Object.assign(V, e.R); Object.assign(V, this.fixas); for (const e of L) if (!e.auto) Object.assign(V, e.R); if (this.ano && Math.hypot(this.g.focus.x - ANO.x, this.g.focus.z - ANO.z) < 170) V.fogo = V.armas = 0; /* na praça da passagem de ano há paz */ return this.V = V; }
  // vale: a regra que está posta, mesmo no menu. regra: a que se cumpre, só dentro de uma cidade da internet
  vale(k) { return this.postas[k] ?? null; }
  regra(k) { return this.on ? this.vale(k) : null; }

  // ---------- Acontecimentos ----------
  // Tudo o que está a decorrer ou por vir, por ordem. Refaz-se de dois em dois segundos
  get programa() { const T = this.agora; if (Math.abs(T - this.tp) > 2000) { this.tp = T; this.prog = programa(this.meus.length ? [...this.E, ...this.meus] : this.E, T, 3, this.sozinha); } return this.prog; }
  // A cidade marca acontecimentos sozinha, a não ser que a regra auto esteja posta
  get sozinha() { const a = this.R.auto; return !(a && (!a[1] || a[1] > this.agora)); }
  // A próxima noite de 31 de Dezembro, a partir de cinco dias antes, para se ir sabendo: { e, dia: 'hoje' | 'amanhã' | 'quinta-feira'… }
  get vesperas() { const T = this.agora, e = datas(T).find(d => d.k === 'ano'); if (!e || e.t0 <= T || e.t0 - T > 432e6 || !(this.sozinha || this.E.some(o => o.k === 'ano' && Math.abs(badalada(o) - badalada(e)) < 6e5))) return null; const d = Math.floor((e.t0 + HORA) / 864e5), n = d - Math.floor((T + HORA) / 864e5); return { e, dia: n < 1 ? 'hoje' : n < 2 ? 'amanhã' : ['quinta-feira', 'sexta-feira', 'sábado', 'domingo', 'segunda-feira', 'terça-feira', 'quarta-feira'][d % 7] }; }
  vivos(k) { const T = this.agora; return this.programa.filter(e => e.t0 <= T && e.t1 > T && (!k || e.k === k)); }
  // A passagem de ano, se estiver a decorrer
  get ano() { return this.on ? this.vivos('ano')[0] || null : null; }
  // Um ensaio só para este jogo, sem mais ninguém o ver: abre-se a morada do jogo com ?ensaio=ano. Não paga nada
  ensaia() { if (this.meus.length || !/[?&]ensaio=ano(&|$)/.test(globalThis.location?.search || '')) return; const t0 = this.agora + 15000; this.meus = [comSitio({ i: 'ensaioano', k: 'ano', t0, t1: t0 + 36e4, n: 'Ensaio da festa', q: 4, kz: 0, ensaio: true })]; this.tp = 0; }
  // Por quanto se multiplica o que se ganha a trabalhar
  get vezes() { if (!this.on) return 1; let v = Math.max(1, this.regra('kz') || 1); for (const e of this.vivos('dobro')) v = Math.max(v, e.kz || 2); return v; }

  // ---------- O que muda no mundo ----------
  // A força dos carros, a gravidade, os preços… Quem precisa lê g.mundo, que está sempre completo: fora das cidades da internet, e quando não
  // há regra nenhuma, é tudo normal. A gravidade e as armas não mudam a meio de uma missão, que conta com elas
  acerta() {
    const g = this.g, M = g.mundo, V = this.on ? this.postas : null, m = !!g.missions?.run; for (const k in NORMAL) M[k] = V?.[k] ?? NORMAL[k]; if (m) M.peso = M.armas = 1;
    const y = -9.81 * M.peso, W = g.phys?.world; if (W && W.gravity.y !== y) { W.gravity.y = y; this.leves = true; }
    /* só pesa menos quem anda a pé, o que está solto e o carro de quem joga: o trânsito, as motas, os barcos e o que voa contam com o peso que têm */
    if (this.leves) { const f = 1 / M.peso, p = g.player; for (const v of g.vehicles) { const k = v === p.car && v.wheels?.length === 4 ? 1 : f; if (v.remoto || !v.body || (v.pesoK ?? 1) === k) continue; v.pesoK = k; v.body.setGravityScale(k, true); } if (f === 1) this.leves = false; }
  }
  // A garrafa de nitro sempre cheia e a chapa que não cede: serve para tudo o que o jogador conduza, seja carro, mota ou barco
  carro() { const M = this.g.mundo, c = this.g.player?.car; if (!c || c.remoto || c.dead) { this.cu = null; return; } if (M.nitro && c.nitro !== undefined && !c.S.pedal) c.nitro = 1; if (!M.dura) this.cu = null; else if (this.cu !== c) { this.cu = c; this.sv = c.health; } else if (c.health < this.sv) c.health = this.sv; else this.sv = c.health; }

  // ---------- Relógio e tempo ----------
  get dias() { return Math.floor(this.seg / DIA_SEG); }
  get semana() { return this.dias % 7; }
  // Na passagem de ano o relógio da cidade é o verdadeiro: faltam para a meia-noite os mesmos segundos que faltam cá fora, e o céu está limpo
  // breu: quem está no Apagão Total vê noite, seja que hora for na cidade (acontece/geradores.js)
  hora() { const a = this.ano; return this.breu && !a ? this.breu : a ? ((24 - (badalada(a) - this.agora) / HORA) % 24 + 24) % 24 : this.regra('hora') ?? horaDe(this.seg % DIA_SEG); }
  tempo() {
    if (this.ano || this.breu) return 'limpo'; const f = this.regra('tempo'); if (f) return f; const t = j => { const r = acaso(j, 71), h = horaDe(j * 240 % DIA_SEG); return r < 0.56 ? 'limpo' : r < 0.77 ? 'nublado' : r < 0.89 ? 'chuva' : h < 10 || h > 20 ? 'cacimbo' : 'nublado'; }, k = Math.floor(this.seg / 240), w = t(k);
    return w === 'chuva' && t(k - 1) === 'chuva' && t(k - 2) === 'chuva' ? 'nublado' : w; /* nunca mais de oito minutos de chuva seguidos */
  }
  // Relâmpagos: todos os vêem ao mesmo tempo. Devolve o número do pedaço de tempo em que cai um, ou nada
  raio() { const k = Math.floor(this.seg / 9); return acaso(k, 33) < 0.5 ? k : null; }
  // Entrar na cidade: acerta logo, sem o céu correr à vista
  entra() { this.ensaia(); const S = this.g.sky; S.propria = false; S.comum = this; S.hour = this.hora(); S.setWeather(this.tempo()); S.envT = 99; }
  update(dt) {
    if ((this.tm -= dt) < 0) { this.tm = 0.3; this.acerta(); } this.carro(); const g = this.g, S = g.sky, on = this.on; S.comum = on ? this : null; if (!on) return; if (S.propria && !g.missions.run && !g.n.falando && !g.cut && !g.n.act) { if ((this.sem += dt) > 2) { S.propria = false; this.sem = 0; } } else this.sem = 0;
    if ((this.t -= dt) > 0) return; this.t = 0.4; g.wxLock = 90; if (!S.propria) { const w = this.tempo(); if (S.weather !== w) S.setWeather(w); } const L = this.seg % 26000 - g.time; if (Math.abs(L - (g.relogio || 0)) > 0.12) g.relogio = L; /* os semáforos têm voltas de 26 segundos */
  }

  // ---------- Faltas de luz ----------
  // A cidade partida em quadrados: em cada noite, uns ficam às escuras e outros não. Devolve o corte que apanha quem está em (x, z)
  corte(x, z, FRACA) {
    if (this.ano || this.breu) return null;
    for (const e of this.E) if (e.k === 'apagao' && e.x !== null && this.agora >= e.t0 && this.agora < e.t1 && Math.hypot(e.x - x, e.z - z) < 280) return { i: e.i, x: e.x, z: e.z, r: 240, falta: (e.t1 - this.agora) / 1000 };
    const h = this.hora(); if (h < 19.4 || h > 23.8 || this.regra('hora') !== null) return null; const L = 240, D = this.dias, I = Math.floor(x / L), J = Math.floor(z / L), s = segDe(h); let q = null, f = 0; /* se dois se tocarem, vale aquele onde se está mais dentro */
    for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const n = (D % 100000) * 256 + (i + 8) * 16 + j + 8, a = (i + 0.5) * L, b = (j + 0.5) * L, r = 170 + acaso(n, 4) * 45, m = r + 60 - Math.hypot(a - x, b - z); if (m <= f) continue; const k = FRACA[zona(a, b)?.id] || 0; if (acaso(n, 1) >= 0.26 * k) continue; const t = s - segDe(19.5 + acaso(n, 2) * 3.4), dura = 48 + acaso(n, 3) * 42; if (t >= 0 && t < dura - 6) { f = m; q = { i: 'n' + n, x: a, z: b, r, falta: dura - t }; } }
    return q;
  }
}
