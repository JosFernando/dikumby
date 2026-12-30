// Poupar a placa gráfica sem estragar a imagem.
// 1) Ritmo certo: a máquina que não aguenta 60 imagens por segundo sem soluços fica nas 30 certas, e um ecrã de 144 não obriga a
//    desenhar 144. Em pausa quase não se desenha.
// 2) A resolução interna segue o tempo que a placa gráfica demora mesmo, medido nela. O tempo entre imagens engana: quando quem se
//    atrasa é o processador, baixar a resolução não dá uma imagem a mais, só a estraga.
// 3) Cada modo tem uma verba: a parte do tempo de cada imagem que a placa pode gastar. O que sobra fica por gastar.
// 4) Aperto: quando é o processador que não chega, a física anda a metade do passo, há menos gente e carros à volta, e o mapa, o som e
//    as sombras refazem-se menos vezes. 0 = tudo, 1 = máquina lenta, 2 = muito lenta. Fica guardado para a vez seguinte.
// Mudar de resolução não custa nada (ver post.js), por isso acerta-se aos poucos e não se dá por isso.
import { clamp, lerp } from './util.js';
import { TEL } from './versao.js';
import { DT, G } from './physics.js';
const CHEIO = 1000 / 60, MEIO = 1000 / 30, PARADO = 110, agora = () => performance.now();
export const VERBA = { auto: 0.55, poupa: 0.36, solta: 0.9 };

// 3 = só nos telemóveis e nas máquinas mais fracas, quando nem o 2 chega: as sombras do sol deixam de se fazer (ficam as dos prédios, que já vêm
//     pintadas, e a mancha debaixo de cada carro e de cada pessoa)
const PARTE = [1, 0.66, 0.45, 0.38], MAPAT = [TEL ? 0.06 : 0.03, 0.09, 0.2, 0.25], SOMT = [0, 0.045, 0.09, 0.1], PERTO = [1e9, 30, 16, 12];

export class Economia {
  constructor(g, gl = g.renderer.getContext()) {
    this.g = g; this.gl = gl; this.ex = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2') || null; this.fila = []; this.livres = []; this.iv = []; this.base = CHEIO; this.tv = 0; this.td = -1e9; this.k = 0; this.volta = 0; this.iu = 0; this.zera();
    const o = g.opt.esc || {}; this.alvo = this.modo === 'poupa' || (this.modo === 'auto' && o.q === g.qname && o.a > 20) ? MEIO : CHEIO; this.castigo = 12000; this.subirT = this.alvo > 20 ? agora() + 25000 : 0; this.provaT = agora() + 6000; this.apT = this.apM = 0; this.apC = 45; this.aperta(o.q === g.qname && o.p >= 0 ? Math.min(this.apMax, o.p | 0) : this.palpite());
    navigator.getBattery?.().then(b => { const v = () => { this.bateria = !b.charging; }; v(); b.addEventListener?.('chargingchange', v); }).catch(() => {});
  }
  // Quem gere o jogo pode pedir aos telemóveis que poupem, se houver muitos a perder a imagem (regra leve, js/comum.js)
  get modo() { return TEL && this.g.comum?.regra('leve') === 1 ? 'poupa' : VERBA[this.g.opt.placa] ? this.g.opt.placa : 'auto'; }
  // Quanto de cada imagem pode a placa gastar, em ms. No estúdio da personagem quase nada se mexe: aí vale a nitidez
  get verba() { const m = this.modo; return (this.g.state === 'play' ? this.alvo : MEIO) * (this.limpo ? 0.85 : VERBA[m] * (m === 'auto' && this.bateria ? 0.88 : 1)); }
  zera() { this.cpu = this.cpu || 8; this.gpu = 0; this.ng = 0; this.falha = 0; this.nq = 0; this.tecto = 9; this.tectoT = 0; this.sobeT = 0; this.med = 0; }
  // Escala mínima com que a imagem ainda se lê bem; abaixo dela só se a placa não conseguir mesmo acabar a tempo
  get chao() { return this.g.Q.min ?? 0.6; }
  get maxima() { return this.g.maxS || this.g.Q.max; }

  // Primeira vez nesta máquina: o tempo que levou a levantar a cidade diz se o processador é lento
  palpite() { const C = this.g.city?.crono, s = C ? Object.values(C).reduce((a, b) => a + (+b || 0), 0) : 0; return s > 20000 ? 2 : s > 9000 || (TEL && (navigator.deviceMemory || 8) <= 3) ? 1 : 0; }
  get apMax() { return /^(movel|baixa)$/.test(this.g.qname) ? 3 : 2; }
  get parte() { return PARTE[this.ap | 0]; }
  get mapaT() { return MAPAT[this.ap | 0]; }
  get somT() { return SOMT[this.ap | 0]; }
  // Imagem sim, imagem não: no aperto, o que está longe de quem joga só faz as suas contas de duas em duas imagens (de três em três ainda mais ao longe), com o
  // tempo todo junto; na imagem do meio limita-se a seguir em frente à velocidade que leva. Quem está ao pé mexe-se em todas. d: metros. Devolve 1, 2 ou 3
  de2(d) { const a = this.ap | 0; return d > PERTO[a] ? (a > 1 && d > 36 ? 3 : 2) : 1; }
  // Quantas imagens passam, pelo menos, entre dois mapas, dois quadrantes ou dois acertos do som: a 7 por segundo, «quatro vezes por segundo» era quase sempre
  get folga() { return this.ap > 2 ? 3 : this.ap > 1 ? 2 : 1; }
  aperta(n) { this.ap = n; if (this.g.post) this.g.post.meia = n > 1 ? 3 : n > 0 || this.g.qname === 'movel' ? 2 : 1; this.finoT = 0; this.g.phys?.passo(n ? DT * 2 : DT); }
  // A meio passo, um carro lançado entra demais naquilo em que bate e salta pelo ar. Quando vai bater (um terço de segundo antes) ou há alguém caído
  // por perto, a física volta ao passo certo por um bocado. Devolve o passo desta imagem
  afina() {
    const g = this.g, F = g.phys; if (!this.ap) return F.dt; const p = g.player, v = p.car, T = g.time;
    if (T >= (this.finoT || 0)) {
      if (p.st === 'rag' || p.b?.rag) this.finoT = T + 0.4; else { const V = v?.vel, s = V && v.speed > 6 ? v.speed : 0; for (const e of g.peds.list) { const x = e.pos.x - g.focus.x, z = e.pos.z - g.focus.z; if (e.st === 'rag' ? Math.abs(x) + Math.abs(z) < 45 : s && Math.abs(x * V.z - z * V.x) < s * 2 && x * V.x + z * V.z > 0 && x * V.x + z * V.z < s * (s * 0.33 + 4)) { this.finoT = T + 0.4; break; } } }
      if (v?.S && v.body && !v.boat && v.speed > 6) { const l = v.vel, s = v.speed, dx = l.x / s, dy = l.y / s, dz = l.z / s, w = v.S.W * 0.44, L = s * 0.33 + v.S.L / 2 + 0.6; for (let k = -1; k < 2; k++) if (F.cast(v.pos.x - dz * w * k, v.pos.y + 0.42, v.pos.z + dx * w * k, dx, dy, dz, L, G.RAY_ALL, v.body)) { this.finoT = T + 0.5; break; } }
    }
    /* a pé, sem nada a rolar por perto e com poucas imagens por segundo, chega metade dos passos */ let d = T < (this.finoT || 0) ? DT : DT * 2; if (d > DT && this.ap > 2 && !v && g.dtS > 0.045 && !this.mexido()) d = DT * 4; if (F.dt !== d) F.passo(d); return d;
  }
  mexido() { const g = this.g, p = g.player, P = p.pos; if (p.emp || p.emb || p.colo || p.st !== 'foot' || g.cable || g.cut) return true; for (const v of g.vehicles) if (v.speed > 0.5 && Math.abs(v.pos.x - P.x) + Math.abs(v.pos.z - P.z) < 11) return true; return false; }
  // Só o processador conta para aqui. Sobe depressa, desce devagar, e cada descida que falha adia mais a seguinte
  mede2(dt) {
    const g = this.g; if (g.state !== 'play' || g.paused || this.modo === 'solta' || g.fixedAp !== undefined) return; const c = this.cpu, T = MEIO;
    this.apM = c > T * (this.ap > 1 ? 1.2 : 0.72) ? this.apM + dt : Math.max(0, this.apM - dt * 2); this.apT = c < T * [0, 0.3, 0.42, 0.62][this.ap] ? this.apT + dt : 0;
    if (this.apM > (this.ap > 1 ? 7 : 3) && this.ap < this.apMax) { this.apM = -4; this.aperta(this.ap + 1); if (this.desceu && g.time - this.desceu < 60) this.apC = Math.min(600, this.apC * 2); this.guarda(); } else if (this.apT > this.apC && this.ap) { this.apT = 0; this.desceu = g.time; this.aperta(this.ap - 1); this.guarda(); }
  }
  // Corre em cada volta do ecrã: diz se é a vez de desenhar uma imagem
  vez(t) {
    const g = this.g, d = t - this.tv; this.tv = t; if (d > 3.5 && d < 60) { const L = this.iv; L.push(d); if (L.length > 48) L.shift(); if (++this.k % 16 === 0) this.base = clamp([...L].sort((a, b) => a - b)[L.length >> 3], 4, 34); }
    const parado = (g.state === 'play' || !!g.meio) && !!g.paused && !g.n?.vista && !g.n?.dentro?.vivo, m = this.modo; if (parado !== this.parado) { this.parado = parado; this.td = -1e9; this.paT = t; }
    /* ao entrar em pausa ainda se desenha um segundo, para a imagem acabar de se juntar */ const alvo = parado ? t - this.paT < 900 ? MEIO : PARADO : m === 'solta' ? 0 : g.state === 'menu' || m === 'poupa' ? MEIO : this.alvo; if (t - this.td < alvo - this.base * 0.45) return false; this.iu = t - this.td; this.td = t; return true;
  }
  // Sem sombras do sol: faz-se uma última folha vazia (tudo ao sol) e não se torna a mexer nela. Assim os programas dos materiais ficam os mesmos
  sombras(sem) { const L = this.g.sky?.light; if (!L || sem === !!this.sem) return; this.sem = sem; const C = L.shadow.camera; if (sem) this.longeS = C.far; C.far = sem ? C.near + 0.001 : this.longeS; C.updateProjectionMatrix(); this.g.renderer.shadowMap.needsUpdate = true; }
  antes() { this.t0 = agora(); const sm = this.g.renderer.shadowMap, sem = this.ap > 2 && this.g.state === 'play' && !this.limpo && !this.g.n?.dentro; if (sem !== !!this.sem) { this.sombras(sem); sm.autoUpdate = false; this.pula = 1; } const p = this.g.player, v = p?.car, n = sem ? 1e9 : this.limpo || this.g.state !== 'play' || !this.ap || (this.ap < 2 && v && v.speed > 5) ? 1 : this.ap > 1 && (v || p).speed < 0.6 && !this.g.cut ? 4 : 2; if (n < 2) { if (this.pula) { sm.autoUpdate = true; this.pula = 0; } } else { this.pula = 1; sm.autoUpdate = false; if (this.g.quadros % n === 0) sm.needsUpdate = true; } this.qa = null; const { gl, ex } = this; if (!ex || this.fila.length > 4) return; const q = this.livres.pop() || gl.createQuery(); gl.beginQuery(ex.TIME_ELAPSED_EXT, q); this.qa = q; }
  depois() {
    const { gl, ex, g } = this, c = agora() - this.t0; if (this.qa) { gl.endQuery(ex.TIME_ELAPSED_EXT); this.fila.push([this.qa, this.volta]); this.qa = null; }
    if (this.fila.length && gl.getQueryParameter(this.fila[0][0], gl.QUERY_RESULT_AVAILABLE)) {
      const mau = gl.getParameter(ex.GPU_DISJOINT_EXT); do { const [q, v] = this.fila.shift(), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.livres.push(q); if (!mau && v === this.volta && ms > 0.05 && ms < 400) this.mede(ms); } while (this.fila.length && gl.getQueryParameter(this.fila[0][0], gl.QUERY_RESULT_AVAILABLE));
    }
    if (this.iu < 400 && (this.limpo || g.state === 'menu' || (g.state === 'play' && !g.paused))) this.regula(c, this.iu);
  }
  mede(ms) { this.ng++; this.gpu = this.gpu ? lerp(this.gpu, Math.min(ms, this.gpu * 2.5), this.ng < 12 ? 0.25 : 0.09) : ms; }
  // O que a placa gastaria com a imagem no mínimo: uma parte fixa (geometria, sombras) e outra que depende dos pontos
  get gpuMin() { const p = (this.chao / this.g.scale) ** 2; return this.gpu * (0.35 + 0.65 * Math.min(1, p)); }

  // c: tempo do processador nesta imagem; iv: tempo desde a anterior
  regula(c, iv) {
    const g = this.g, T = agora(); this.cpu = lerp(this.cpu, Math.min(c, 120), 0.06); this.nq++; this.mede2(Math.min(iv, 200) / 1000); if (g.fixedScale) return; const m = this.modo;
    // Ritmo: 60 quando se aguenta, 30 certas quando não. Cada tentativa falhada adia mais a seguinte
    if (g.state === 'play' && !g.paused) {
      this.falha = lerp(this.falha, iv > this.alvo * 1.35 ? 1 : 0, 0.03);
      if (m === 'poupa') this.alvo = MEIO; else if (m === 'solta') this.alvo = CHEIO;
      else if (this.alvo < 20) { if (this.falha > 0.2 && T > this.provaT && (this.cpu > 11.5 || !this.ex || (this.gpu && this.gpuMin > 13))) this.muda(MEIO, T); }
      else if (T > this.subirT && this.falha < 0.05 && this.cpu < 12 && (!this.ex || (this.gpu && this.gpuMin < 11.5))) this.muda(CHEIO, T);
    }
    const Q = this.maxima, s = g.scale; if (T > this.tectoT) this.tecto = 9;
    if (this.ex) {
      if (!this.gpu || this.ng < 8 || this.nq < 10) return; const v = this.verba, r = v / this.gpu; let n = s; if (r < 0.94 || (r > 1.1 && this.nq > 24 && T > this.sobeT)) n = s * clamp(Math.sqrt(Math.max(0.3, (r * 0.98 - 0.35) / 0.65)), 0.82, 1.06);
      const fim = this.gpu > this.alvo * 0.95 ? 0.42 : Math.min(s, this.chao); n = clamp(n, n < s ? fim : this.chao, Math.min(Q, this.tecto)); if (n < s && r < 0.9) { this.tecto = s * 0.98; this.tectoT = T + 5000; this.sobeT = T + 2000; } this.escala(n, T);
    } else {
      // Sem cronómetro na placa: baixa, compara, e volta atrás se não ganhou nada
      this.med = this.med ? lerp(this.med, iv, 0.05) : iv; if (this.nq < 50 || g.state !== 'play') return; const E = this.exp;
      if (E) { this.exp = null; if (E.d < 0 && this.med > E.m * 0.95) { this.sobeT = T + 20000; this.desceT = T + 30000; this.escala(E.s, T); return; } if (E.d > 0 && this.falha > 0.2) { this.sobeT = T + 30000; this.escala(E.s, T); return; } }
      if (this.falha > 0.3 && c < iv * 0.6 && T > (this.desceT || 0) && s > 0.42) { this.exp = { d: -1, m: this.med, s }; this.escala(Math.max(0.42, s * 0.87), T); } else if (this.falha < 0.04 && T > this.sobeT && s < Q) { this.exp = { d: 1, m: this.med, s }; this.sobeT = T + 4000; this.escala(Math.min(Q, s * 1.08), T); }
    }
  }
  muda(a, T) { const desce = a > this.alvo; this.alvo = a; this.falha = 0; this.tecto = 9; if (desce) { this.subirT = T + this.castigo; this.castigo = Math.min(this.castigo * 2, 180000); } else this.provaT = T + 2500; this.guarda(); }
  escala(n, T) { const g = this.g; if (Math.abs(n - g.scale) < 0.008) return; g.scale = n; g.poeEscala(); this.volta++; this.gpu = 0; this.ng = 0; this.nq = 0; this.falha *= 0.5; this.med = 0; if (T - (this.gT || 0) > 5000 && !this.limpo) this.guarda(); }
  guarda() { const g = this.g; this.gT = agora(); g.opt.esc = { q: g.qname, s: +g.scale.toFixed(3), a: +this.alvo.toFixed(1), p: this.ap }; }
  // Percentagem da placa que o jogo está a usar, para quem quer ver os números
  get uso() { return this.gpu && this.iu < 400 ? Math.min(100, Math.round(100 * this.gpu / Math.max(this.iu, this.gpu))) : null; }
}
