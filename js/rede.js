// Vários jogadores na mesma Luanda. Cada jogo simula a sua cidade e publica o estado do seu jogador;
// os amigos aparecem com corpo, carro, nome e frases. Três pontes, o mesmo formato:
//   Casa: servidor.mjs --amigos, dentro da rede Wi-Fi. Sala: quem tem a mesma página do claude.ai aberta.
//   Nuvem: o jogo posto na internet, com cidades abertas a toda a gente e salas por código (js/nuvem.js); a página diz onde está a ponte em <html data-rede>.
import { Assento, LIMITE } from './gente/assento.js';
import { senta, levanta } from './carros/sentado.js';
import { amigoEntra, amigoSai } from './carros/embarque.js';
import { lugarDe } from './veiculos/passageiro.js';
import { poeNoTransito } from './veiculos/rumo.js';
import { rect, toca } from './veiculos/agua.js';
import * as THREE from 'three';
import { Vehicle } from './vehicle.js';
import { SPECS } from './carbody.js';
import { placaValida } from './carros/atlas.js';
import { Body, LOOKS, lookDe, temMalha } from './people.js';
import { valido } from './perfil/aspecto.js';
import { regra } from './perfil/quem.js';
import { eTitulo } from './perfil/feitos.js';
import { Boat } from './barco.js';
import { PLACES } from './city.js';
import { zona } from './bairros.js';
import { Nuvem, novaPartilhada } from './nuvem.js';
import { SITIO } from './versao.js';
import { MARGINAL, temBanda } from './perfil/banda.js';
import { duraHora } from './horas.js';
import { clamp, lerp, damp, wrapAngle, fmtKz } from './util.js';
import { tela } from './tela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s), t1 = V(), t2 = V(), q1 = new THREE.Quaternion();
const TEMPO = ['limpo', 'nublado', 'chuva', 'cacimbo'], CORES = ['#ffc93c', '#7fe3ee', '#ff8460', '#a6e36b', '#d9a5ff', '#ff9ec4', '#8fb8ff', '#f4efe2', '#5fd3a8', '#ff7b7b', '#d9e05a', '#b795ff', '#6ec6ff', '#ffb4e6', '#e3c99a', '#9be0d0'];
// Veículos que não vêm de SPECS: FABRICA.mota = (g, pos, yaw, cor) => veículo. Cada módulo regista os seus
export const FABRICA = {}; const tipo = k => typeof k === 'string' && (k === 'lancha' || Object.hasOwn(SPECS, k) || Object.hasOwn(FABRICA, k)) ? k : null;
export const FRASES = ['Wí, tudo fixe?', 'Bora lá!', 'Espera por mim!', 'Vem cá, mô kamba', 'Sobe, dou-te boleia', 'Foge, é a polícia!', 'Que banga!', 'Desculpa, foi sem querer'];
export const FIGURAS = [['kiala', 'Kiala'], ['p0', 'Nelo'], ['p1', 'Tchissola'], ['p2', 'Zito'], ['p3', 'Luena'], ['p4', 'Kandengue'], ['p5', 'Mila'], ['p6', 'Dinho'], ['p7', 'Neusa'], ['p8', 'Man Toy'], ['p9', 'Mena'], ['p10', 'Bessa'], ['p11', 'Weza'], ['p12', 'Kota Mingo'], ['p13', 'Nayma'], ['beto', 'Mecânico'], ['kupapata', 'Piloto'], ['mama1', 'Mamã']].filter(f => LOOKS[f[0]]);
const AR = 1, NADA = 2, CAIDO = 4, SEGURA = 8, SOCO = 16, DANCA = 32, AUSENTE = 64, BOLEIA = 128, C_TRAVA = 1, C_RE = 2, C_BUZINA = 4, C_NITRO = 8, C_SIRENE = 16, C_MAO = 32, C_ACELERA = 64, C_VOA = 128, C_CAPOTA = 256, C_CHOFER = 512;

// O que alguém está a fazer, em duas palavras, para a lista de quem está na cidade
const FAZ = ['', 'em missão', 'num desafio', 'em casa', 'numa loja', 'dentro de um sítio', 'com que fazer', 'numa corrida'], DUAS = /^(mota|rapida|tresrodas|bicicleta|kupapata)/, AGUA = /^(chata|canoa|motadagua|lancha|iate|patrulha|catamara)/, VOA = /^(heli|aviao)/;
export function fazendo(a) { const e = a.e; if (!e) return ''; const f = FAZ[e.m?.faz | 0] || '', c = e.c?.k; return e.a & AUSENTE ? 'ausente' : f && !/^(em casa|numa loja|dentro)/.test(f) && f !== FAZ[6] ? f : e.a & BOLEIA ? 'à boleia' : c ? (VOA.test(c) ? 'a voar' : AGUA.test(c) ? 'no mar' : DUAS.test(c) ? (/^bici/.test(c) ? 'de bicicleta' : 'de mota') : 'ao volante') : f && f !== FAZ[6] ? f : e.a & CAIDO ? 'no chão' : e.a & NADA ? 'a nadar' : e.a & DANCA ? 'a dançar' : e.s > 4.6 ? 'a correr' : f; }

// Está em cima de outro veículo, ou de quem joga e anda a pé? f = folga em metros (negativo: já metido lá dentro)
const soltavel = (g, v) => !emCima(g, v, -0.06);
function emCima(g, v, f) { const a = rect(v), p = g.player, m = Math.max(0, f) + 0.32; for (const o of g.vehicles) if (o !== v && !o.removed && Math.abs(o.pos.y - v.pos.y) < 2.4 && toca(a, rect(o), f)) return true; if (p.car) return false; const l = v.local(p.pos, t2); return Math.abs(l.x) < a.w / 2 + m && Math.abs(l.z) < a.l / 2 + m && l.y > -2 && l.y < 1.6; }

// ---------- O que chega de fora é só dados: tipo, limites e listas fechadas ----------
const num = (v, a, b, d = 0) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d, lista = (v, n) => Array.isArray(v) && v.length >= n ? v : null, id = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/i.test(v) ? v : null;
// Dados dos módulos (núcleo.poe / evento): objecto pequeno, só números, textos curtos e listas curtas
const valor = (v, f) => typeof v === 'number' ? num(v, -1e13, 1e13) : typeof v === 'boolean' ? +v : typeof v === 'string' ? v.replace(/[\p{C}\u2028\u2029]/gu, ' ').slice(0, 140) : Array.isArray(v) && f > 0 ? v.slice(0, 16).map(i => valor(i, f - 1)) : null;
const extras = o => { if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const r = {}; let n = 0; for (const k of Object.keys(o)) if (/^[a-z]{1,8}$/.test(k) && n++ < 20) r[k] = valor(o[k], 2); return r; };
// «às 20:15» se for hoje ou esta noite, «3 de janeiro» se for mais longe, «novo aviso» se não tiver fim à vista
const quando = t => { const f = t - Date.now(), d = new Date(t); return f > 3e10 ? 'novo aviso' : f > 72e6 ? d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }) : 'às ' + d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }); };
export const limpaNome = v => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
function limpa(e) {
  const p = lista(e?.p, 4); if (!p) return null; const c = lista(e.c, 16), k = c && tipo(c[0]), n = c && id(c[2]); let q = null; if (c) { q = new THREE.Quaternion(num(c[3], -1, 1), num(c[4], -1, 1), num(c[5], -1, 1), num(c[6], -1, 1)); if (q.lengthSq() < 0.5) q.identity(); q.normalize(); }
  const f = lista(e.f, 2), h = lista(e.h, 3), r = lista(e.k, 4), w = lista(e.w, 2), m = lista(e.m, 4);
  return { nome: limpaNome(e.n) || 'Amigo', look: Object.hasOwn(LOOKS, e.l) ? e.l : 'p0', cor: num(e.r, 0, 9) | 0, av: valido(e.v) ? e.v : null, // v = avatar em texto curto; quem ainda não o manda fica com a figura l
    q: num(e.q, 0, 1e13, 1e13), t: num(e.t, 0, 1e13), x: num(p[0], -960, 1600), y: num(p[1], -40, 900), z: num(p[2], -1040, 1520), yaw: num(p[3], -10, 10), s: num(e.s, 0, 90), a: num(e.a, 0, 1023) | 0,
    c: k && n ? { k, cor: /^#[0-9a-f]{6}$/i.test(c[1]) ? c[1] : '#8a8a8a', n, q, vx: num(c[7], -90, 90), vy: num(c[8], -60, 60), vz: num(c[9], -90, 90), st: num(c[10], -0.7, 0.7), fl: num(c[11], 0, 1023) | 0, rpm: num(c[12], 0, 9500), vida: num(c[13], -50, 100, 100), desl: num(c[14], 0, 3), wy: num(c[15], -9, 9) } : null,
    b: id(e.b), m: m && { banda: typeof m[0] === 'string' && temBanda(m[0]) ? m[0] : '', tit: eTitulo(m[1]) ? m[1] : '', est: num(m[2], 0, 5) | 0, faz: num(m[3], 0, 7) | 0, sala: typeof m[4] === 'string' && /^[\w:.-]{0,24}$/.test(m[4]) ? m[4] : null, sen: num(m[5], 0, LIMITE) | 0, niv: num(m[6], 0, 99) | 0, kz: typeof m[7] === 'number' && m[7] >= 0 ? Math.round(num(m[7], 0, 1e12)) : -1 /* -1: quem o esconde, ou uma versão antiga que não o diz */, seg: num(m[8], 0, 9999) | 0 }, f: f ? [num(f[0], 0, FRASES.length - 1) | 0, num(f[1], 0, 1e9) | 0] : null, h: h ? [num(h[0], 0, 24) % 24, TEMPO[num(h[1], 0, 3) | 0], num(h[2], 0, 1e7), num(h[3], 0, 1e13, num(e.t, 0, 1e13))] : null, k: r && id(r[0]) ? { id: r[0], x: num(r[1], -930, 1570), z: num(r[2], -1010, 1490), ms: num(r[3], -4e5, 15000) } : null, w: w && id(w[0]) ? [w[0], num(w[1], 0, 6e5)] : null, mod: extras(e.x) };
}
const novo = () => Math.random().toString(36).slice(2, 9);
// O número partilhado de um carro leva a matrícula lá dentro (MAR7051UExk3f9): assim todos lêem a mesma chapa
const nidDe = v => placaValida(v?.matricula) ? v.matricula.replace(/-/g, '') + 'x' + novo().slice(0, 5) : novo(), placaDe = n => { const m = /^(MAR?)(\d\d)(\d\d)([A-Z]{2})x/.exec(n || ''); return m ? `${m[1]}-${m[2]}-${m[3]}-${m[4]}` : undefined; };

// ---------- Um amigo ----------
class Amigo {
  constructor(rede, ident) { this.eAmigo = true; this.r = rede; this.g = rede.g; this.id = ident; this.buf = []; this.pos = V(); this.vel = V(); this.yaw = 0; this.nome = ''; this.sp = 0; this.a = 0; this.fn = null; this.alvo = { p: V(), q: new THREE.Quaternion(), v: V(), wy: 0 }; this.erro = [0, 0, 0]; this.tarde = 25; this.salto = 95; this.ord = 0; this.etq = document.createElement('p'); this.etq.hidden = true; this.etq.append(document.createElement('b'), document.createElement('i'), document.createElement('small')); $('#nomes').append(this.etq); const n = rede.malta().length; this.cor = CORES.find(c => !rede.malta().some(a => a.cor === c)) || CORES[n % 8]; this.etq.style.setProperty('--c', this.cor); }
  // Cada rede treme à sua maneira. Mede-se de quanto em quanto tempo chegam notícias (salto) e quanto se atrasam as piores (tarde): mostra-se a
  // pessoa só com o atraso que for preciso para ela andar sem soluços, e não mais
  recebe(bruto) {
    const e = limpa(bruto), agora = performance.now(); if (!e) return false; const primeiro = !this.e; if (!primeiro && e.t < this.e.t && this.e.t - e.t < 3000) return true; const off = agora - e.t, onde = primeiro || e.c || this.e.c ? null : this.agora(); if (this.off === undefined || Math.abs(off - this.off) > 1500) { this.off = off; this.buf.length = 0; this.tarde = 25; this.salto = 95; } else { this.off = Math.min(off, this.off + 0.5); const l = off - this.off, s = e.t - this.e.t; if (s > 5) { this.tarde = Math.max(l, this.tarde - (this.tarde - l) * 0.025); this.salto += (clamp(s, 40, 260) - this.salto) * 0.08; } }
    if (primeiro || e.nome !== this.cru) { this.cru = e.nome; this.nome = this.r.ponte?.aberta && regra(e.nome) ? 'Jogador' : e.nome; this.etq.firstChild.textContent = this.nome; } if (this.e && Math.hypot(e.x - this.e.x, e.z - this.e.z) > 40) this.buf.length = 0; this.e = e; this.visto = agora; const u = this.buf.at(-1); if (u && u.t === e.t) this.buf[this.buf.length - 1] = e; else this.buf.push(e); if (this.buf.length > 30) this.buf.shift();
    // O que se adivinhou não era bem assim: a diferença gasta-se devagar, em vez de dar um salto
    if (onde) { const n = this.agora(), d = Math.hypot(onde[0] - n[0], onde[2] - n[2]); if (d < 1.5) for (let i = 0; i < 3; i++) this.erro[i] += onde[i] - n[i]; else this.erro.fill(0); }
    if (e.f && this.fn !== null && e.f[1] !== this.fn && this.g.vida) this.g.vida.fala.diz(this, FRASES[e.f[0]], 3.4, 2.3, 'jog'); this.fn = e.f ? e.f[1] : 0; if (primeiro) { this.pos.set(e.x, e.y, e.z); this.yaw = e.yaw; } if (e.k) this.r.convite(this, e.k); this.g.n?.chegou(this, e.mod); return true;
  }
  // As salas ficam todas à mesma altura, por cima da casa delas: quem está noutra sala, ou na rua, não se vê daqui
  get comigo() { const s = this.e?.m?.sala; return s == null || s === (this.g.n?.dentro?.id || '').slice(0, 24); }
  // Posição no passado recente, entre duas mensagens; se faltarem, prolonga um pouco o movimento
  amostra(atraso) { const B = this.buf, T = performance.now() - this.off - atraso; while (B.length > 2 && B[1].t <= T) B.shift(); const a = B[0], b = B[1] || a, k = b.t > a.t ? clamp((T - a.t) / (b.t - a.t), 0, 1) : 0, ex = clamp((T - b.t) / 1000, 0, 0.3); return { a, b, k, ex }; }
  // Onde está agora quem anda a pé. Se a notícia seguinte se atrasar, segue mais um passo no mesmo rumo
  agora() { const { a, b, k, ex } = this.amostra(this.atr || 120), m = k >= 1 && ex > 0 && b.s > 0.5 && b.t - a.t > 5 ? Math.min(ex, 0.14) * 1000 / Math.max(b.t - a.t, 40) : 0, f = k + m; return [a.x + (b.x - a.x) * f, lerp(a.y, b.y, k), a.z + (b.z - a.z) * f, a, b, k]; }
  update(dt) {
    const g = this.g, e = this.e; if (!e) return; const cam = g.camera.position, quer = clamp(this.salto * (e.c ? 0.6 : 1.1) + this.tarde + (this.r.ponte?.folga || 10), 55, e.c ? 240 : 400); this.atr = this.atr ? this.atr + clamp(quer - this.atr, -dt * 70, dt * 260) : quer; const { a, b, k, ex } = this.amostra(this.atr), mudo = performance.now() - this.visto > 1200; this.a = e.a; this.sp = e.s; const L = Math.hypot(e.x - cam.x, e.z - cam.z);
    // De quem anda longe só interessa o ponto no mapa: corpo e carro fazem-se quando chega perto
    if (L > (this.v || this.b ? 400 : 330)) { if (this.v) this.larga(true); if (this.b) { this.fimQueda(); this.b.dispose(); this.b = null; } this.pos.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)); this.vel.set(0, 0, 0); this.yaw = b.yaw; this.etiqueta(cam); return; }
    if (e.c) {
      this.fimQueda(); const v = this.pega(e.c), c = b.c || e.c, d = a.c || c, A = this.alvo; A.v.set(lerp(d.vx, c.vx, k), lerp(d.vy, c.vy, k), lerp(d.vz, c.vz, k)); if (mudo) A.v.set(0, 0, 0); A.p.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)).addScaledVector(A.v, ex); A.q.slerpQuaternions(d.q, c.q, k); A.wy = mudo ? 0 : c.wy; if (this.b && !this.b.sent) this.b.root.visible = false; if (!v) { this.pos.copy(A.p); this.etiqueta(cam); return; } this.pos.copy(v.pos); this.vel.copy(A.v); this.painel(v, e.c, dt); if (!v.boat && !v.assento) this.noCarro(v, v.chofer ? lugarDe(v) : 0, dt);
    } else {
      if (this.v) this.larga(); const E = this.erro, f = Math.exp(-dt * 9), n = this.agora(); for (let i = 0; i < 3; i++) E[i] *= f; const x = n[0] + E[0], y = n[1] + E[1], z = n[2] + E[2], ox = this.pos.x, oz = this.pos.z; this.pos.set(x, y, z); this.yaw = a.yaw + wrapAngle(b.yaw - a.yaw) * k; this.vel.set((x - ox) / dt, 0, (z - oz) / dt); const B = this.corpo(e), d2 = this.pos.distanceToSquared(cam); if (!B) { this.etiqueta(cam); return; }
      const px = this.puxado && g.time - this.puxado.t < 2 ? this.puxado : null; /* foi outra pessoa que o tirou do carro (carros/tirada.js) */ if (B.sent && !(e.a & BOLEIA)) amigoSai(B, this.pos, px); this.peT = g.time; if (e.a & BOLEIA) { this.fimQueda(); const v = [...g.vehicles].find(v => v.nid === e.b); if (v) this.pos.copy(v.rp); if (!v || v.boat || v.assento) B.root.visible = false; else this.noCarro(v, this.r.banco(v, this.id), dt); }
      else if (e.a & CAIDO || (B.rag && g.time < (this.quedaT || 0))) { if (!B.rag) { const P = B.pas; if (P && !P.dentro && P.u > 0.55) P.larga(); else { B.pas = null; if (px?.s) B.root.position.set(e.x, e.y, e.z); else B.root.position.copy(this.pos); B.root.rotation.set(0, this.yaw, 0); } B.root.visible = true; B.ragdoll((px ? t1.set(px.x, 0.9, px.z) : t1.set(clamp(this.vel.x, -9, 9), 2, clamp(this.vel.z, -9, 9))).clone()); this.puxado = null; } const h = B.syncRagdoll(dt); if (Math.hypot(h.x - x, h.z - z) > 5) this.fimQueda(); }
      else { this.fimQueda(true); B.root.visible = d2 < 40000 && this.comigo; const sn = e.s < 0.6 && e.m?.sen || 0; this.vi ??= g.time; if (sn && !this.as) this.as = new Assento(g, (this.ord * 0.37 + 0.11) % 1, sn, g.time - this.vi < 2); const sk = this.as?.passo(dt, sn, this.pos, this.yaw); if (sk === undefined) this.as = null; B.root.position.copy(this.pos); if (sk) B.root.position.y += sk; B.root.rotation.set(0, this.yaw, 0); if (e.a & SOCO) { if (!this.soco) { this.soco = true; B.a.punch = 1; this.r.empurrao(this); } } else this.soco = false; this.lod = (this.lod || 0) + dt; if ((B.root.visible || this.prancha) && (this.lod > (this.surf || (this.ord < 6 && d2 < 2500) ? 0 : this.ord < 14 ? 0.03 : 0.075))) { const s = { speed: Math.min(e.s, 7), air: !!(e.a & AR), swim: !!(e.a & NADA), hold: !!(e.a & SEGURA), dance: !!(e.a & DANCA) }, f = this.fogo; if (this.surf?.[0]) { s.speed = 0; s.air = false; s.swim = this.surf[0] === 4; } if (f) { g.n.m.armas?.poseAmigo(this); f.antes(B, this.lod, s); } B.pose(this.lod, s); this.as?.corpo(B, g.time); if (this.puxa) g.n.m.fogo?.tc.corpo(this, B); if (this.gesto) g.n.m.papo?.corpo(this, B, this.lod); if (this.leva) g.n.m.objectos?.corpoAmigo(this, B, this.lod); if (this.tj?.ge || this.tjc?.k) g.n.m.emprego?.meias?.corpo(this, B, this.lod); if (this.surf) g.n.m.surf?.corpoAmigo(this, B, this.lod); f?.depois(B, this.lod); this.lod = 0; } if (B.pas) B.pas.aplica(dt); }
    }
    this.etiqueta(cam);
  }
  // Corpo do amigo: o avatar dele, ou a figura antiga. Muda no máximo de segundo e meio em segundo e meio, e nunca a meio de uma queda
  corpo(e) { const k = e.av || e.look + e.cor, T = performance.now(); if (!this.b && T < this.r.obraT) return null; /* um corpo novo de cada vez, para a cidade não engasgar quando está cheia */ if (!this.b || (this.bk !== k && T > this.bt && !this.b.rag)) { const look = e.av ? lookDe(e.av) : e.look; if (!temMalha(look, 1)) return this.b || null; if (!this.b) this.r.obraT = T + 180; this.b?.dispose(); this.bk = k; this.bt = T + 1500; this.b = new Body(this.g, look, 1, e.av ? 0 : e.cor); this.b.extra = this.extra; } return this.b; }
  // Dentro do carro vê-se a mesma pessoa que anda a pé, ao volante ou num dos outros bancos
  noCarro(v, i, dt) { if (v.asp?.n !== 0) { if (this.b) { levanta(this.b); this.b.root.visible = false; } return; } const B = this.corpo(this.e); if (!B || B.rag) return; if (!B.sent && this.g.time - this.peT < 0.6) amigoEntra(B, v, i); B.root.visible = senta(B, v, i, dt, (i === 0 && this.susto) || undefined); }
  fimQueda(vivo) { if (!this.b?.rag) return; if (vivo) { this.b.levanta({ vel: 1.3, yaw: this.yaw, chao: this.pos.y, x: this.pos.x, z: this.pos.z }); return; } this.b.endRagdoll(); this.b.root.rotation.set(0, this.yaw, 0); } // gancho:lutas
  // ---- Carro do amigo: corpo físico que segue o estado recebido e ainda assim cede às pancadas ----
  pega(c) {
    const g = this.g; let v = this.v; if (v && (v.removed || v.nid !== c.n || v.kind !== c.k)) { if (!v.removed) this.larga(); v = null; } if (v) return v; const minha = g.player.car;
    v = [...g.vehicles].find(o => o.nid === c.n && o !== minha && !o.remoto && o.kind === c.k) || (c.k === 'lancha' && g.lancha !== minha && !g.lancha.remoto ? g.lancha : null); const e = this.e;
    if (!v) { const T = performance.now(); if (T < this.r.obraT) return null; this.r.obraT = T + 180; const p = t1.set(e.x, e.y, e.z), yaw = Math.atan2(2 * (c.q.x * c.q.z + c.q.w * c.q.y), 1 - 2 * (c.q.x ** 2 + c.q.y ** 2)); v = c.k === 'lancha' ? new Boat(g, p.clone(), yaw) : FABRICA[c.k] ? FABRICA[c.k](g, p.clone(), yaw, c.cor) : new Vehicle(g, c.k, c.cor, p.clone(), yaw, { matricula: placaDe(c.n), dirt: 0.2, rosto: 0, capota: !!(c.fl & C_CAPOTA) }); if (v.boat || FABRICA[c.k]) v.extra = true; }
    if (v.j) g.juntos?.larga(v); v.nid = c.n; v.remoto = this; v.driver = this; v.ai = null; v.lock = null; v.hazard = false; v.moved = true; v.abandoned = false; v.keep = true; v.towed = false; v.step = dt => this.segue(v, dt); v.body.setGravityScale(0, true); v.body.wakeUp(); this.v = v; this.tNovo = g.time + 0.6; return v;
  }
  larga(some) {
    const v = this.v, g = this.g; this.v = null; if (!v || v.removed) return; delete v.step; v.remoto = null; v.driver = null; v.body.setGravityScale(1, true); v.pesoK = 1; this.r.solido(v); v.ctl.throttle = v.ctl.brake = v.ctl.steer = 0; v.ctl.hand = v.speed < 5 ? 1 : 0; v.siren = v.nitroOn = false; if (g.player.car === v) { if (v.tirando > g.time) { /* tiraram-no à força: quem ia ao lado sai também */ g.player.exit(); v.keep = false; g.hud.toast(`Tiraram ${this.nome} do volante`, 'alerta'); return; } v.driver = 'player'; v.ctl.hand = 0; g.hud.toast(`${this.nome} largou o volante. Agora é teu!`, 'bom'); return; }
    if (v.boat || v.extra) { if (v.extra && !v.boat && ((this.puxado && g.time - this.puxado.t < 2) || g.player.emb?.a === this)) { /* atiraram-no abaixo da mota: ela fica ali, para quem a quiser */ v.extra = v.keep = false; v.abandoned = true; return; } if (v.extra) v.remove(); return; } v.keep = false; /* era um táxi: o motorista segue a vida dele */ if (v.chofer) { v.chofer = false; v.foi = true; if (poeNoTransito(g, v)) return; } v.abandoned = true; if (some && v.pos.distanceTo(g.focus) > 40) v.remove();
  }
  segue(v, dt) {
    /* os veículos dos outros jogadores não chocam com ninguém se a cidade assim mandar, nem quando aparecem em cima de outro (o barco deles estava onde está o nosso). Só voltam a ser sólidos depois de saírem de lá */ const nada = !this.g.mundo.bater || !!this.g.player.grelha; if (!v.fant) { if (nada || (this.g.time < this.tNovo && emCima(this.g, v, -0.12))) v.fantasma(true); } else if (!nada && (this.nV = (this.nV || 0) + 1) % 10 === 0 && !emCima(this.g, v, 0.3)) v.fantasma(false); const b = v.body, A = this.alvo, p = b.translation(), r = b.rotation(); v.pp.copy(v.pos); v.pq.copy(v.quat); v.pos.set(p.x, p.y, p.z); v.quat.set(r.x, r.y, r.z, r.w); A.p.addScaledVector(A.v, dt); const ex = A.p.x - p.x, ey = A.p.y - p.y, ez = A.p.z - p.z;
    if (ex * ex + ey * ey + ez * ez > 49) { this.tNovo = this.g.time + 0.4; b.setTranslation(A.p, true); b.setRotation(A.q, true); b.setLinvel(A.v, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); v.pos.copy(A.p); v.pp.copy(A.p); v.quat.copy(A.q); v.pq.copy(A.q); }
    else { const l = b.linvel(), w = b.angvel(), k = 1 - Math.exp(-dt * 20), K = 9; b.setLinvel({ x: lerp(l.x, A.v.x + ex * K, k), y: lerp(l.y, A.v.y + ey * K, k), z: lerp(l.z, A.v.z + ez * K, k) }, true); q1.copy(v.quat).invert().premultiply(A.q); const s = (q1.w < 0 ? -2 : 2) * K; b.setAngvel({ x: lerp(w.x, q1.x * s, k), y: lerp(w.y, q1.y * s + A.wy, k), z: lerp(w.z, q1.z * s, k) }, true); }
    v.vel.copy(A.v); v.speed = A.v.length(); v.fwd.set(0, 0, 1).applyQuaternion(v.quat); v.up.set(0, 1, 0).applyQuaternion(v.quat); v.fwdSpeed = A.v.dot(v.fwd); if (v.wheels) { const w = v.fwdSpeed / v.S.R; for (const k of v.wheels) { k.omega = w; k.rot += w * dt; } }
  }
  painel(v, c, dt) {
    const g = this.g, f = c.fl; v.ctl.brake = f & C_TRAVA ? 1 : 0; v.ctl.throttle = f & C_ACELERA ? 1 : 0; v.ctl.hand = f & C_MAO ? 1 : 0; v.gear = f & C_RE ? -1 : 1; v.nitroOn = !!(f & C_NITRO); v.siren = !!(f & C_SIRENE); v.rpm = damp(v.rpm || c.rpm, c.rpm, 12, dt); v.load = v.ctl.throttle; v.health = v.dead ? 0 : c.vida; if (v.dead && c.vida > 5) { v.repair(); v.paint(c.cor); } if (v.color !== c.cor && !v.dead && v.paint) v.paint(c.cor); if (v.S.capota) v.asp?.capota(!!(f & C_CAPOTA)); v.chofer = !!(f & C_CHOFER); v.engineOn = true; if (v.boat || !v.wheels?.length) { v.power = v.ctl.throttle; return; }
    const perto = v.pos.distanceToSquared(g.camera.position) < 8100, voa = !!(f & C_VOA); v.contacts = voa ? 0 : 4; for (const k of v.wheels) { k.steer = k.rear ? 0 : c.st; k.hit = !voa; k.slip = c.desl * (k.rear ? 1 : 0.6); if (perto) { v.world(t2.set(k.x, k.ay - v.S.travel + k.comp - v.S.R, k.z), k.cp); k.surf = g.city.surface(k.cp.x, k.cp.z, g.city.inCity(k.cp.x, k.cp.z) ? 'asphalt' : 'terrain'); } } if (f & C_BUZINA && perto) g.aiHorn = 0.12;
  }
  // O nome por cima da cabeça só o têm as pessoas que estão a jogar; na cidade aberta lêem-se de mais perto, para não encher o ecrã
  etiqueta(cam) { const g = this.g, E = this.etq, R = this.r, laco = R.laco(this), alt = this.v ? this.v.S.H + 0.45 : 2.02; t1.copy(this.v ? this.v.rp : this.pos); t1.y += alt; const d = t1.distanceTo(cam); t1.project(g.camera); const on = g.opt.nomes !== false && g.mundo.nomes > 0 && t1.z < 1 && d < (laco ? 300 : 130) && Math.abs(t1.x) < 1 && Math.abs(t1.y) < 1 && !g.cut && !g.menuOpen && this.comigo; if (E.hidden === on) E.hidden = !on; if (on) { this.ex = (t1.x * 0.5 + 0.5) * tela.w; this.ey = (0.5 - t1.y * 0.5) * tela.h; this.ed = d; if (this.lc !== laco) { this.lc = laco; E.classList.toggle('laco', laco && !!R.ponte?.aberta); } const m = d > 30 ? Math.round(d / 5) * 5 : 0; if (m !== this.dm) { this.dm = m; E.dataset.m = m ? m + ' m' : ''; } const F = this.e?.m, nv = F?.niv || '', kz = d < 24 && F?.kz >= 0 ? fmtKz(F.kz) : ''; if (nv !== this.dn) { this.dn = nv; E.children[1].textContent = nv; } if (kz !== this.dk) { this.dk = kz; E.children[2].textContent = kz; } } }
  sai() { this.larga(true); this.fimQueda(); this.b?.dispose(); this.b = null; this.etq.remove(); }
}

// ---------- Pontes ----------
class Casa { // rede local
  constructor(r, info) { this.r = r; this.info = info; this.casa = true; this.sala = info.sala || new URLSearchParams(location.search).get('sala') || ''; }
  static async procura() { try { const s = new URLSearchParams(location.search).get('sala') || '', x = await fetch('rede?sala=' + encodeURIComponent(s), { cache: 'no-store' }); if (!x.ok) return null; const j = await x.json(); return j?.mare ? j : null; } catch { return null; } }
  liga() { this.quer = true; const w = this.w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/rede?sala=${encodeURIComponent(this.sala)}`); let abriu = false; w.onopen = () => { abriu = true; this.r.estado('ligado'); }; w.onmessage = m => { let o; try { o = JSON.parse(m.data); } catch { return; } if (o.t === 'ola') { this.r.eu = o.id; for (const a of o.todos || []) this.r.recebe(a.id, a.e); } else if (o.t === 'e') this.r.recebe(o.id, o.e); else if (o.t === 'fora') this.r.sai(o.id); }; w.onclose = () => { if (this.w !== w) return; this.r.todosFora(); if (!this.quer) return; this.r.estado(abriu ? 'caiu' : 'recusado'); if (abriu || this.jaEsteve) { this.jaEsteve = true; setTimeout(() => { if (this.quer && this.w === w) this.liga(); }, 2500); } }; }
  envia(e) { if (this.w?.readyState === 1 && this.w.bufferedAmount < 16000) this.w.send(JSON.stringify(e)); }
  desliga() { this.quer = false; this.w?.close(); this.w = null; }
}
class Sala { // página partilhada do claude.ai: presença de quem a tem aberta
  constructor(r, room) { this.r = r; this.room = room; }
  liga() { this.quer = true; const vivos = new Set(), room = this.room; this.solta?.(); this.solta = room.onPeers(({ peers, left }) => { for (const p of left) if (vivos.delete(p.peer)) this.r.sai(p.peer); for (const p of peers) { if (p.sameTab) { this.r.eu = p.peer; continue; } const e = p.presence; if (p.kind !== 'viewer' || !e || !Array.isArray(e.p)) { if (vivos.delete(p.peer)) this.r.sai(p.peer); continue; } if (p === this['_' + p.peer]) continue; this['_' + p.peer] = p; vivos.add(p.peer); this.r.recebe(p.peer, e); } }, () => { this.quer = false; this.r.todosFora(); this.r.estado('caiu'); }); this.r.estado('ligado'); }
  envia(e) { this.room.presence(e).catch(() => {}); }
  desliga() { this.quer = false; this.solta?.(); this.solta = null; this.room.presence({ p: null, c: null }).catch(() => {}); }
}

// Quem se bloqueou, guardado neste aparelho: o selo que o sítio deu e o nome que a pessoa tinha
const BLOQ = 'dikumby-bloqueados', lidos = () => { try { const L = JSON.parse(localStorage.getItem(BLOQ)); return (Array.isArray(L) ? L : []).filter(b => /^[0-9a-f]{10}$/.test(b?.k)).slice(0, 60).map(b => ({ k: b.k, n: limpaNome(b.n) || 'Jogador' })); } catch { return []; } }, guardaB = L => { try { localStorage.setItem(BLOQ, JSON.stringify(L.map(({ k, n }) => ({ k, n })))); } catch { /* sem sítio onde guardar: vale até fechar o jogo */ } };

// ---------- A sala ----------
export class Rede {
  constructor(g) {
    this.g = g; this.amigos = new Map(); this.on = false; this.t = 0; this.eu = null; this.q = Date.now(); this.fala = [0, 0]; this.corrida = null; this.chegada = null; this.danca = false; this.obraT = 0; this.lacos = new Set(); this.fora = new Set(); this.presos = new Set(); this.idos = new Map(); this.blq = lidos(); this.aSelar = new Map(); const o = g.opt.rede || {}; this.nome = limpaNome(o.nome) || ''; this.fig = Math.max(0, FIGURAS.findIndex(f => f[0] === o.look)); this.cor = o.cor | 0; this.estadoT = 'procura'; this.procura();
    addEventListener('pagehide', () => this.ponte?.desliga()); setInterval(() => { if (this.on && document.hidden) this.envia(true); }, 1000);
  }
  async procura() { const N = document.documentElement.dataset.rede; /* os programas de teste nunca vão parar ao sítio verdadeiro */ if (N) this.ponte = new Nuvem(this, N); else if (window.claude && typeof window.claude.use === 'function') { let room = null; try { room = await window.claude.use('room'); } catch { /* sem sala */ } this.ponte = room ? new Sala(this, room) : null; } else { const j = await Casa.procura(); this.ponte = j?.amigos || (j && navigator.webdriver) ? new Casa(this, j) : location.protocol.startsWith('http') && !navigator.webdriver ? new Nuvem(this, SITIO + '/api/rede', SITIO) : null; } this.estado(this.ponte ? 'pronto' : 'sozinho'); }
  malta() { return [...this.amigos.values()]; }
  // Só as pessoas: sem os que o próprio jogo comanda (js/mod/bots.js)
  gente() { return this.malta().filter(a => !a.bot); }
  estado(e) { this.estadoT = e; if (e === 'caiu' && this.g.pulso) this.g.pulso.quedas++; this.onestado?.(e); if (!this.on) return; const casa = this.porque(e); if (casa) this.g.hud.toast(casa, 'alerta'); if (e === 'caiu') this.g.hud.toast('A ligação caiu. A tentar outra vez…', 'alerta'); if (e === 'recusado') this.g.hud.toast('A sala recusou: código errado ou lugares cheios', 'alerta'); if (e === 'cheia') this.g.hud.toast('A sala está cheia. Ficas na tua Luanda', 'alerta'); if (e === 'dorme') this.g.hud.toast('A sala descansou por estares sem mexer. Anda um pouco e ela volta'); /* sem sala, o jogo volta a ser de uma pessoa só: a cidade enche-se outra vez e a pausa pára o tempo */ if (casa || e === 'cheia' || e === 'recusado') this.fecha(); }
  // O que quem gere o jogo decidiu: sala fechada, pessoa barrada por uns tempos, ou cidades em obras
  porque(e) { const P = this.ponte; return e === 'fechada' ? 'Esta cidade foi fechada. Continuas a jogar só' : e === 'manutencao' ? 'As cidades online estão em obras. Continuas a jogar só' : e === 'barrado' ? `Não podes entrar nas cidades online${P?.ate ? ' até ' + quando(P.ate) : ''}. Podes jogar só` : ''; }
  daCasa(o) { if (this.on) this.g.n.m.correio?.chega(o); }
  calado(ate) { const antes = this.mudoAte > Date.now(); this.mudoAte = ate; if (!this.on) return; if (ate > Date.now()) this.g.hud.toast(`Até ${quando(ate)} não podes escrever aos outros. Frases e gestos continuam`, 'alerta'); else if (antes) this.g.hud.toast('Já podes escrever aos outros outra vez', 'bom'); }
  // Na sala com código, toda a gente veio por convite. Na cidade aberta, amigo é quem os dois lados aceitaram
  laco(a) { return !this.ponte?.aberta || this.lacos.has(a.id); }
  // Bloquear serve para toda a gente, amigos também, e até para quem acabou de sair. Pela internet vale para os dois lados e para os outros dias: o sítio
  // dá um selo desse par, e é ele que se guarda aqui (nunca quem a pessoa é). Na rede de casa vale enquanto a sala durar
  bloqueia(a, calado) { const v = this.amigos.get(a.id); this.fora.add(a.id); this.lacos.delete(a.id); this.idos.delete(a.id); if (!a.bot) { this.aSelar.set(a.id, a.nome); this.ponte?.bloqueia?.(a.id); } if (v) { v.sai(); this.amigos.delete(a.id); this.g.n?.avisa('jogadorSaiu', v); } this.conta(); if (!calado) this.g.hud.toast(`${a.nome} já não te vê nem te fala`, 'bom'); }
  selado(id, k) { const n = this.aSelar.get(id); if (!n || !/^[0-9a-f]{10}$/.test(k)) return; this.aSelar.delete(id); this.blq = [{ k, n, id }, ...this.blq.filter(b => b.k !== k)].slice(0, 60); guardaB(this.blq); }
  desbloqueia(b) { this.blq = this.blq.filter(o => o !== b); guardaB(this.blq); if (b.id) this.fora.delete(b.id); this.ponte?.desbloqueia?.(b.k); this.g.hud.toast(`${b.n} já pode voltar a aparecer`, 'bom'); }
  // Quem saiu há menos de dez minutos: ainda se pode bloquear ou denunciar
  sairam() { const T = Date.now(); for (const [i, q] of this.idos) if (T - q.t > 58e4 || this.amigos.has(i)) this.idos.delete(i); return [...this.idos.values()].reverse(); }
  recebe(i, e, bot) { if (!this.on || this.fora.has(i)) return; let a = this.amigos.get(i); const novoA = !a; if (!a) { if (!bot && this.gente().length >= (this.ponte?.max || 8) - 1) return; a = new Amigo(this, i); a.bot = !!bot; this.amigos.set(i, a); } if (!a.recebe(e)) { if (novoA) { a.sai(); this.amigos.delete(i); } return; } if (novoA) { if (this.laco(a)) this.g.hud.toast(`${a.nome} entrou na cidade`, 'bom'); this.conta(); this.t = 0; } }
  sai(i) { const a = this.amigos.get(i); if (!a) return; a.sai(); this.amigos.delete(i); this.idos.delete(i); this.idos.set(i, { id: i, nome: a.nome, cor: a.cor, av: a.e?.av, bot: a.bot, laco: this.laco(a), t: Date.now() }); if (this.idos.size > 6) this.idos.delete(this.idos.keys().next().value); if (this.laco(a)) this.g.hud.toast(`${a.nome} saiu da cidade`); this.conta(); this.g.n?.avisa('jogadorSaiu', a); }
  todosFora() { for (const a of this.amigos.values()) a.sai(); this.amigos.clear(); this.conta(); }
  conta() { const n = this.amigos.size, e = $('#malta'), P = this.ponte; e.hidden = !this.on; if (!this.g.n?.m?.presentes?.conta(e, n + 1)) e.textContent = P?.aberta ? `${P.cidade ? 'Luanda aberta' : 'Sala partilhada'} · ${n + 1}` : n ? `${n + 1} na cidade` : P?.nuvem ? `Sala ${P.sala}` : 'À espera de amigos'; this.onconta?.(); }
  nid(v) { return nidDe(v); }

  // ---- Entrar e sair ----
  entra() {
    const g = this.g, pl = g.player, [look] = FIGURAS[this.fig], av = g.n?.m?.perfil?.entraNaSala?.(this.nome); this.lembra(av, look); const P = this.ponte; if (P?.nuvem && this.aberta) { P.sala = P.convidada || P.melhor(); P.convidada = null; P.salta = 0; } if (P?.nuvem) P.convite = P.sala !== P.minha; this.on = true; this.q = Date.now(); g.begin(!!g.saved); g.density = 0.65; if (!av) pl.vestir(this.cor, look); this.ponte?.liga(); if (P?.nuvem) g.comum.entra(); this.conta(); $('#falar').hidden = false; const a = Math.random() * 6.28, r = 2 + (P?.aberta ? Math.random() * 5 : 0), B = g.n?.m?.perfil?.partida?.(); let x = -356 + Math.cos(a) * 2, z = 8 + Math.sin(a) * r; if (B) { /* cada um na sua banda; duas pessoas da mesma não nascem uma em cima da outra */ const q = g.city.acha(B.x + Math.cos(a) * 1.5, B.z + Math.sin(a) * 1.5, 0.5, 4, 0.2) || B; x = q.x; z = q.z; } pl.place(x, g.city.ground(x, z) + 0.05, z, B ? B.yaw : 2.6); pl.cam.t = null; g.save(); clearTimeout(this.jt); this.jt = setTimeout(() => { const m = !B && !P?.aberta && this.malta()[0]; if (m && this.g.state === 'play' && !pl.car && Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z) > 60 && Math.hypot(pl.pos.x - x, pl.pos.z - z) < 40) this.junta(m); }, 1800);
  }
  // Pela internet entra-se de uma vez, sem formulário: quem já tem jogo guardado entra como está, e quem chega agora traz a ficha acabada de
  // fazer. sala é um código; sem nada, a cidade aberta onde há mais gente. Começa-se à porta de casa ou na banda, e não lá dentro: é na rua que está a malta
  entraNet(sala, novo) {
    const g = this.g, pl = g.player, P = this.ponte, F = g.n.m.perfil, C = g.n.m.casas; P.sala = sala || P.melhor(); P.convidada = null; P.convite = P.sala !== P.minha; P.salta = 0; this.aberta = P.aberta; this.lacos.clear(); if (novo) F.novo = novo; F.vai = true; F.fresco = !!novo; F.marginal = F.bandaRede === MARGINAL; F.ir = 0; this.on = true; this.q = Date.now(); g.begin(!novo && !!g.saved);
    this.nome = limpaNome(F.chama) || 'Jogador'; this.lembra(F.av); g.density = 0.65; P.liga(); g.comum.entra(); this.conta(); $('#falar').hidden = false; const c = C?.morada, L = c && C.tem(c) && !C.c?.[c]?.fora && C.F?.[c] || F.partida(), a = Math.random() * 6.28, r = P.aberta ? Math.random() * 5 : 0; let x = -356 + Math.cos(a) * 2, z = 8 + Math.sin(a) * r; if (L) { const q = g.city.acha(L.x + Math.cos(a) * 1.5, L.z + Math.sin(a) * 1.5, 0.5, 4, 0.2) || L; x = q.x; z = q.z; }
    pl.place(x, g.city.ground(x, z) + 0.05, z, L ? L.yaw : 2.6); pl.cam.t = null; g.focus.copy(pl.pos); this.porta = [x, z]; this.chegou = g.time; g.save();
  }
  lembra(av, look = FIGURAS[this.fig][0]) { const g = this.g, o = g.opt.rede || {}; g.opt.rede = { ...o, nome: this.nome, look, cor: this.cor, ...(av && { av }), ...(this.ponte?.minha && { sala: this.ponte.minha, com: this.ponte.com }), aberta: !!this.aberta }; }
  // ---- Abrir a cidade aos outros, ou fechá-la, sem sair de onde se está ----
  // sala: 'aberta' é a cidade de toda a gente onde há mais pessoas; 'partilhada' é uma sala nova que fica na lista; um código é essa sala; sem nada, a minha
  async abre(sala) {
    const g = this.g, P = this.ponte, vez = this.vezA = (this.vezA || 0) + 1; if (!P) return false; if (!this.nome) this.nome = limpaNome(g.n?.m?.perfil?.chama) || 'Kiala'; const k = !P.nuvem ? null : sala === 'aberta' ? P.cidade && this.on ? P.sala : await P.escolhe() : sala === 'partilhada' ? novaPartilhada() : sala || P.minha; if (vez !== this.vezA) return false; if (this.on && k === P.sala) return true;
    this.fecha(true); if (k) { P.sala = k; P.convite = k !== P.minha; } this.aberta = !!P.aberta; this.lembra(g.n?.m?.perfil?.av); this.on = true; this.q = Date.now(); this.t = 0; g.density = 0.65; P.salta = 0; P.liga(); this.porta = [g.focus.x, g.focus.z]; this.chegou = g.time; this.conta(); $('#falar').hidden = false; if (g.menuOpen) g.paused = false; g.guardaOpt(); return true;
  }
  fecha(troca) { if (!this.on) return; const g = this.g; clearTimeout(this.jt); this.ponte?.desliga(); this.acaba(); for (const a of this.amigos.values()) a.sai(); this.amigos.clear(); this.mestre = null; this.frases(false); if (g.player.car?.remoto) g.player.exit(); this.on = false; this.lacos.clear(); this.idos.clear(); this.aSelar.clear(); if (troca) return; this.vezA = (this.vezA || 0) + 1; g.density = 1; this.conta(); $('#falar').hidden = true; if (g.menuOpen && g.state === 'play') g.paused = true; }
  // Ir de uma vez para outro sítio da rua, com o ecrã a preto pelo meio. onde() escolhe o sítio exacto já no escuro: { x, y, z, yaw }
  async vai(onde, diz) {
    const g = this.g, p = g.player, z = ms => new Promise(r => setTimeout(r, ms)); if (g.missions.run) { g.hud.toast('Acaba primeiro a missão'); return false; } if (g.police.level) { g.hud.toast('Despista a polícia primeiro'); return false; } if (g.cut || g.dying) return false;
    g.resume(); g.cut = true; g.fade(1); await z(700); if (g.n?.dentro) await g.n.sai({ ja: true }); if (p.car) p.exit(); const q = onde(), longe = Math.hypot(q.x - g.focus.x, q.z - g.focus.z) > 150; p.place(q.x, q.y, q.z, q.yaw); p.cam.t = null; g.focus.copy(p.pos); g.sky.envT = 9; if (longe) g.povoa(); await z(350); g.cut = false; g.fade(0); g.hud.toast(diz); return true;
  }
  // Ao lado de um amigo: à frente dele, ou na berma se vai de carro. Dentro de casa de alguém não se aparece de repente
  junta(a) {
    if (a.pos.y > 200) { this.g.hud.toast(`${a.nome} está dentro de um edifício. Tenta já a seguir`); return false; }
    return this.vai(() => { const g = this.g; let x = a.pos.x, z = a.pos.z; if (a.v || a.e?.c) { const n = g.traffic.roads.nearestEdge(x, z), l = Math.hypot(n.dx, n.dz) || 1; if (n.d < 25) { x = n.x - n.dz / l * (n.e.hw + 1.2); z = n.z + n.dx / l * (n.e.hw + 1.2); } } else { x += Math.sin(a.yaw) * 1.8; z += Math.cos(a.yaw) * 1.8; } return { x, z, y: Math.max(g.city.ground(x, z), a.v ? -9 : a.pos.y - 0.4) + 0.06, yaw: Math.atan2(a.pos.x - x, a.pos.z - z) }; }, `Foste ter com ${a.nome}`);
  }
  // Lugar para mais uma pessoa à volta de um ponto. Os lugares são uma espiral, e cada jogador tem os seus, pela ordem dos números de todos os que
  // estão na cidade: chegando muitos ao mesmo tempo, ninguém calha em cima de ninguém. Nem de um carro, nem na estrada, nem onde fora(x, z) disser
  lugarAoPe(x, z, fora) {
    const g = this.g, c = g.city, M = [...this.amigos.values()], rd = g.traffic.roads, T = [String(this.eu || ''), ...M.map(a => String(a.id))].sort(), n = Math.max(6, T.length), eu = T.indexOf(String(this.eu || ''));
    /* os lugares que a cidade deixa, em espiral e pela mesma ordem para todos; na estrada só em último caso */ const L = [], junta = (de, ate, estrada) => { for (let j = de; j < ate && L.length < n * 8; j++) { const r = 2.4 + 1.3 * Math.sqrt(j), a = j * 2.39996, p = c.acha(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.6, 0.6, 0.5); if (!p || (typeof fora === 'function' && fora(p.x, p.z)) || L.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.25)) continue; if (!estrada) { const E = rd.nearestEdge(p.x, p.z); if (E && E.d < E.e.hw + 0.3) continue; } L.push({ x: p.x, z: p.z }); } };
    const livre = p => { for (const a of M) if (Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 1.5) return false; for (const e of g.peds.list) if (Math.abs(e.pos.x - p.x) < 0.9 && Math.abs(e.pos.z - p.z) < 0.9) return false; for (const v of g.vehicles) if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < v.S.L / 2 + 0.6) return false; return true; };
    /* primeiro os seus (o número eu, eu + n, eu + 2n…); se estão todos tapados, o primeiro livre dos outros */ junta(0, 260); if (L.length < n) junta(0, 260, true); for (let k = eu; k < L.length; k += n) if (livre(L[k])) return L[k]; for (let k = 0; k < L.length; k++) { const p = L[(eu * 41 + k) % L.length]; if (livre(p)) return p; } return c.acha(x, z, 0.6, 40, 0.8) || { x, z };
  }
  // Para um sítio público, virado para o que lá se passa (olha) ou para quem lá está
  salta(x, z, nome, fora, olha) { return this.vai(() => { const g = this.g, a = Math.random() * 6.28, q = this.lugarAoPe(x, z, fora), m = olha && Math.hypot(olha.x - q.x, olha.z - q.z) > 1 ? { pos: olha } : this.malta().filter(b => Math.hypot(b.pos.x - q.x, b.pos.z - q.z) < 170).sort((b, c) => Math.hypot(b.pos.x - q.x, b.pos.z - q.z) - Math.hypot(c.pos.x - q.x, c.pos.z - q.z))[0]; return { x: q.x, z: q.z, y: g.city.ground(q.x, q.z) + 0.06, yaw: m ? Math.atan2(m.pos.x - q.x, m.pos.z - q.z) : a }; }, nome); }
  // Em que banco vai cada passageiro: por ordem de identificação, para todos verem o mesmo
  banco(v, id) { const L = []; for (const a of this.amigos.values()) if (a.e && a.e.a & BOLEIA && a.e.b === v.nid && !a.e.c) L.push(a.id); if (this.g.player.car === v && v.remoto) L.push(this.eu || ''); L.sort(); return 1 + Math.max(0, L.indexOf(id || '')); }
  boleia(v) { const g = this.g, p = g.player, a = v.remoto; p.dropCable(); p.car = v; p.b.root.visible = false; p.body = null; g.audio.porta?.('carroFecha'); g.hud.vehicle(v.S.nome); g.hud.toast(`Vais à boleia com ${a.nome}`, 'bom'); p.cam.yaw = Math.atan2(v.fwd.x, v.fwd.z); if (!v.boat) for (const k of v.wheels) k.slip = 0; }
  // O amigo empurrou: se estás à frente, vais ao chão
  empurrao(a) { const g = this.g, p = g.player; if (!this.laco(a) || g.n?.m?.fogo) return; if (p.car || p.st !== 'foot' || g.cut) return; const dx = p.pos.x - a.pos.x, dz = p.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d > 1.9 || Math.abs(p.pos.y - a.pos.y) > 1.2 || (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / (d || 1) < 0.35) return; g.audio.hit(); p.ragdoll(V(dx / (d || 1) * 3.2, 1.6, dz / (d || 1) * 3.2)); g.hud.toast(`${a.nome} empurrou-te`); }

  // ---- Frases e dança ----
  frases(on) { const e = $('#frases'); if (on && !e.children.length) FRASES.forEach((f, i) => { const b = document.createElement('button'); b.textContent = f; b.dataset.n = i + 1; b.onclick = () => this.diz(i); e.append(b); }), [['9', 'Dançar kuduro', () => this.dancar()], ['0', 'Propor corrida', () => this.propor()]].forEach(([n, t, f]) => { const b = document.createElement('button'); b.textContent = t; b.dataset.n = n; b.onclick = () => { f(); this.frases(false); }; e.append(b); }); e.classList.toggle('so', !this.on); e.hidden = !on; this.g.tel?.fala(on); }
  // Gestos, danças e frases: também para quem anda sozinho
  teclaV() { const g = this.g, I = g.input; if (g.menuOpen || g.cut || g.state !== 'play') return; const F = this.fr_ ||= $('#frases'); if (I.pressed('KeyV')) this.frases(F.hidden); if (!F.hidden) for (let i = 0; i < 10; i++) if (I.pressed('Digit' + ((i + 1) % 10))) { if (i < 8) this.diz(i); else { if (i === 8) this.dancar(); else if (this.on) this.propor(); this.frases(false); } } }
  diz(i) { const p = this.g.player; this.fala = [i, this.fala[1] + 1]; this.g.vida.fala.diz(p.car || p, FRASES[i], 3, p.car ? 2.2 : 2.05, 'jog'); this.t = 0; this.frases(false); this.g.n.m.bots?.ouve(i); }
  dancar() { const p = this.g.player; if (p.car || p.st !== 'foot' || p.swim) return; p.danca = !p.danca; if (p.danca) this.g.hud.toast('Kuduro! Anda para parar.'); }

  // ---- Corrida entre amigos ----
  propor() {
    const g = this.g; if (this.corrida) { g.hud.toast('Já há uma corrida a decorrer'); return; } if (g.missions.run) { g.hud.toast('Acaba primeiro a missão'); return; } let d = g.goalUser; if (!d) { const L = Object.entries(PLACES).filter(([k, p]) => k !== 'savana' && k !== 'miradouro' && Math.hypot(p.x - g.focus.x, p.z - g.focus.z) > 260); const [, p] = L[(Math.random() * L.length) | 0]; d = [p.x, p.z]; } const n = g.traffic.roads.nearestEdge(d[0], d[1]); this.monta({ id: novo(), x: n.x, z: n.z, parte: performance.now() + 10000, minha: true });
  }
  convite(a, k) { if (this.corrida?.id === k.id || this.vistas?.has(k.id) || k.ms < -3000) return; (this.vistas ||= new Set()).add(k.id); const g = this.g, longe = Math.hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z) > 160; if (this.corrida || g.missions.run || longe) { g.hud.toast(`${a.nome} vai fazer uma corrida até ${this.lugar(k.x, k.z)}`); return; } this.monta({ id: k.id, x: k.x, z: k.z, parte: performance.now() + k.ms, dono: a.nome }); }
  lugar(x, z) { for (const p of Object.values(PLACES)) if (Math.hypot(p.x - x, p.z - z) < 70) return p.nome; return zona(x, z)?.[0] || 'fora da cidade'; }
  monta(c) { const g = this.g; this.corrida = c; this.chegada = null; c.nome = this.lugar(c.x, c.z); c.d = Math.hypot(c.x - g.focus.x, c.z - g.focus.z); this.marca ||= g.missions.makeMarker('#ffc93c'); this.marca.position.set(c.x, g.city.ground(c.x, c.z), c.z); this.marca.scale.set(9, 6, 9); this.marca.visible = true; g.setRoute(c.x, c.z); g.hud.banner('Corrida', `${c.dono ? c.dono + ' desafia: ' : ''}até ${c.nome}`); g.audio.ui(1); this.t = 0; }
  acaba(m) { const g = this.g; if (!this.corrida) return; this.corrida = null; if (this.marca) this.marca.visible = false; if (!g.missions.run) { g.setRoute(); g.hud.race(); } if (m) g.hud.toast(m); }
  corre(dt) {
    const g = this.g, c = this.corrida; if (!c) return; const s = (performance.now() - c.parte) / 1000; if (g.missions.run) { this.acaba('Saíste da corrida'); return; }
    if (s < 0) { const n = Math.ceil(-s); if (n !== c.n) { c.n = n; if (n < 4) { g.hud.big(n); g.audio.tone?.(440, 440, 0.12, 0.2, 'square'); } else g.hud.hint(`Corrida até ${c.nome} em ${n} segundos. Apanha um carro!`, 1.3); } return; } if (!c.foi) { c.foi = true; g.hud.big('Já!'); g.audio.tone?.(880, 880, 0.35, 0.2, 'square'); }
    const outros = this.malta().filter(a => a.e?.w?.[0] === c.id).map(a => [a.e.w[1], a.nome]), lim = 60 + c.d / 5; if (!c.fim) { const r = this.malta().filter(a => Math.hypot(a.pos.x - c.x, a.pos.z - c.z) < Math.hypot(g.focus.x - c.x, g.focus.z - c.z)).length; g.hud.race(Math.max(r, outros.length) + 1, this.amigos.size + 1, s); if (Math.hypot(g.focus.x - c.x, g.focus.z - c.z) < 10.5 && g.player.st !== 'rag') { c.fim = s; this.chegada = [c.id, Math.round(s * 1000)]; this.t = 0; const pos = outros.filter(o => o[0] < s * 1000).length + 1, pr = g.n.ganho(this.amigos.size ? [1500, 700, 300][pos - 1] || 100 : 200); g.player.money += pr; g.audio.success(); g.hud.banner(`${pos}.º lugar`, `${s.toFixed(1).replace('.', ',')} s · +${fmtKz(pr)}`, 'bom'); g.setRoute(); this.marca.visible = false; g.hud.race(); g.stats.corridas = (g.stats.corridas || 0) + 1; } }
    if (s > lim || (c.fim && s > c.fim + 12)) this.acaba(c.fim ? '' : 'A corrida acabou sem ti');
  }

  // Os nomes não se tapam uns aos outros: quem está mais perto fica no sítio, os de trás sobem
  arruma(dt) {
    const L = this.nL ||= [], P = this.nP ||= []; L.length = P.length = 0; for (const a of this.amigos.values()) if (!a.etq.hidden) L.push(a); else a.eo = 0; if (!L.length) return; L.sort((a, b) => a.ed - b.ed);
    for (const a of L) { const k = clamp(1.06 - a.ed / 210, 0.72, 1), w = (a.nome.length * 8.6 + 34 + (a.dm ? 40 : 0) + (a.dn ? 25 : 0)) * k * 0.5, h = (a.dk ? 53 : 30) * k; let y = a.ey; for (let i = 0, n = 0; i < P.length && n < 24; i++) { const q = P[i]; if (Math.abs(q.x - a.ex) < q.w + w && y > q.y - q.h && y - h < q.y) { y = q.y - q.h - 1; i = -1; n++; } } P.push({ x: a.ex, y, w, h }); a.eo = damp(a.eo || 0, y - a.ey, 10, dt); a.etq.style.transform = `translate(${a.ex.toFixed(1)}px,${(a.ey + a.eo).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`; }
  }

  // ---- Envio ----
  envia(ausente) {
    const g = this.g, p = g.player, v = p.car, X = g.n?.saida(), av = p.traje || g.n?.m?.perfil?.av || '', r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000, a = ausente || document.hidden; let fl = 0, c = null, b = null, P = p.pos;
    if (v && v.remoto) { fl |= BOLEIA; b = v.nid; } else if (v) { v.nid ||= nidDe(v); P = v.pos; const k = v.ctl, q = v.quat, w = v.body.angvel(); let f = 0; if (k.brake > 0.05) f |= C_TRAVA; if (v.gear < 0) f |= C_RE; if (g.input.horn) f |= C_BUZINA; if (v.nitroOn) f |= C_NITRO; if (v.siren) f |= C_SIRENE; if (k.hand) f |= C_MAO; if (k.throttle > 0.05) f |= C_ACELERA; if (v.airT > 0.1) f |= C_VOA; if (v.asp?.capAlvo) f |= C_CAPOTA; if (v.leva) f |= C_CHOFER; c = [v.kind, v.color || '#eeeae0', v.nid, r3(q.x), r3(q.y), r3(q.z), r3(q.w), a ? 0 : r2(v.vel.x), a ? 0 : r2(v.vel.y), a ? 0 : r2(v.vel.z), r3(v.steer || 0), f, Math.round(v.rpm || 0), Math.round(v.dead ? 0 : v.health), r2(Math.min(3, v.slipFx || 0)), a ? 0 : r2(w.y)]; if (!/^#[0-9a-f]{6}$/i.test(c[1])) c[1] = '#8a8a8a'; }
    else { if (!p.grounded && !p.swim && p.air > 0.12) fl |= AR; if (p.swim) fl |= NADA; if (p.st === 'rag') fl |= CAIDO; if (g.cable || g.input.aim) fl |= SEGURA; if (p.b.a.punch > 0.35) fl |= SOCO; if (p.danca || g.n.act?.nome === 'danca') fl |= DANCA; } if (a) fl |= AUSENTE;
    this.ponte?.envia({ n: this.nome, l: av ? (av[1] === '1' ? 'kiala' : 'p0') : FIGURAS[this.fig][0], r: av ? av.charCodeAt(23) % 6 : this.cor, ...(av && { v: av }), q: this.q, t: Math.round(performance.now()), p: [r3(P.x), r3(P.y), r3(P.z), r2(wrapAngle(p.yaw))], s: a ? 0 : r2(p.speed), a: fl, c, b, f: this.fala[1] ? this.fala : null, m: g.n?.m?.presentes?.ficha() || null, h: [r3(g.sky.hour), Math.max(0, TEMPO.indexOf(g.sky.weather)), r2(g.time + (g.relogio || 0))], k: this.corrida?.minha ? [this.corrida.id, r2(this.corrida.x), r2(this.corrida.z), Math.round(this.corrida.parte - performance.now())] : null, w: this.chegada, ...(X ? { x: X } : {}) });
  }
  // Quem chegou primeiro manda na hora, no tempo e nos semáforos
  relogio() { if (this.ponte?.nuvem) return; /* pela internet manda o relógio do sítio (js/comum.js) */ let m = null; for (const a of this.amigos.values()) if (a.e?.h && (a.e.q < this.q || (a.e.q === this.q && a.id < this.eu)) && (!m || a.e.q < m.e.q)) m = a; const g = this.g; this.mestre = m; if (!m) return; const [h0, w, t, i] = m.e.h, ha = Math.max(0, performance.now() - m.off - i) / 1000, h = (h0 + ha / duraHora(h0)) % 24, d = Math.abs(h - g.sky.hour); if (d > 0.05 && d < 23.9) { if (d > 0.4) g.sky.envT = 9; g.sky.hour = h; } if (g.sky.weather !== w) g.sky.setWeather(w); g.wxLock = 90; const T = t + ha - g.time; if (Math.abs(T - (g.relogio || 0)) > 0.35) g.relogio = T; }
  // Um veículo que alguém largou volta a chocar com os outros, mas só quando não estiver em cima de nenhum
  solido(v) { if (soltavel(this.g, v)) v.fantasma?.(false); else { v.fantasma?.(true); this.presos.add(v); } }
  update(dt) {
    this.teclaV(); if (this.presos.size && (this.tP = (this.tP || 0) - dt) <= 0) { this.tP = 0.25; for (const v of this.presos) if (v.removed || v.remoto) this.presos.delete(v); else if (!emCima(this.g, v, 0.25)) { v.fantasma(false); this.presos.delete(v); } } if (!this.on) return; const g = this.g, p = g.player; for (const a of this.amigos.values()) { a.update(dt); if (performance.now() - a.visto > 30000) this.sai(a.id); } this.arruma(dt); this.corre(dt); if ((this.tO = (this.tO || 0) - dt) <= 0) { this.tO = 0.3; const c = g.camera.position; [...this.amigos.values()].map(a => [a.pos.distanceToSquared(c), a]).sort((a, b) => a[0] - b[0]).forEach((x, i) => { x[1].ord = i; }); } this.t -= dt; if (this.t <= 0) { this.t = Math.max(0, this.t + (this.ponte?.passo?.() ?? 0.085)); this.envia(); this.relogio(); }
  }
}
