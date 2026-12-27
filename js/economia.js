// Poupar a placa gráfica sem estragar a imagem.
// 1) Ritmo certo: a máquina que não aguenta 60 imagens por segundo sem soluços fica nas 30 certas, e um ecrã de 144 não obriga a
//    desenhar 144. Em pausa quase não se desenha.
// 2) A resolução interna segue o tempo que a placa gráfica demora mesmo, medido nela. O tempo entre imagens engana: quando quem se
//    atrasa é o processador, baixar a resolução não dá uma imagem a mais, só a estraga.
// 3) Cada modo tem uma verba: a parte do tempo de cada imagem que a placa pode gastar. O que sobra fica por gastar.
// Mudar de resolução não custa nada (ver post.js), por isso acerta-se aos poucos e não se dá por isso.
import { clamp, lerp } from './util.js';
import { TEL } from './versao.js';
const CHEIO = 1000 / 60, MEIO = 1000 / 30, PARADO = 110, agora = () => performance.now();
export const VERBA = { auto: 0.55, poupa: 0.36, solta: 0.9 };

export class Economia {
  constructor(g, gl = g.renderer.getContext()) {
    this.g = g; this.gl = gl; this.ex = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2') || null; this.fila = []; this.livres = []; this.iv = []; this.base = CHEIO; this.tv = 0; this.td = -1e9; this.k = 0; this.volta = 0; this.iu = 0; this.zera();
    const o = g.opt.esc || {}; this.alvo = this.modo === 'poupa' || (this.modo === 'auto' && o.q === g.qname && o.a > 20) ? MEIO : CHEIO; this.castigo = 12000; this.subirT = this.alvo > 20 ? agora() + 25000 : 0; this.provaT = agora() + 6000;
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

  // Corre em cada volta do ecrã: diz se é a vez de desenhar uma imagem
  vez(t) {
    const g = this.g, d = t - this.tv; this.tv = t; if (d > 3.5 && d < 60) { const L = this.iv; L.push(d); if (L.length > 48) L.shift(); if (++this.k % 16 === 0) this.base = clamp([...L].sort((a, b) => a - b)[L.length >> 3], 4, 34); }
    const parado = (g.state === 'play' || !!g.meio) && !!g.paused && !g.n?.vista && !g.n?.dentro?.vivo, m = this.modo; if (parado !== this.parado) { this.parado = parado; this.td = -1e9; this.paT = t; }
    /* ao entrar em pausa ainda se desenha um segundo, para a imagem acabar de se juntar */ const alvo = parado ? t - this.paT < 900 ? MEIO : PARADO : m === 'solta' ? 0 : g.state === 'menu' || m === 'poupa' ? MEIO : this.alvo; if (t - this.td < alvo - this.base * 0.45) return false; this.iu = t - this.td; this.td = t; return true;
  }
  antes() { this.t0 = agora(); this.qa = null; const { gl, ex } = this; if (!ex || this.fila.length > 4) return; const q = this.livres.pop() || gl.createQuery(); gl.beginQuery(ex.TIME_ELAPSED_EXT, q); this.qa = q; }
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
    const g = this.g, T = agora(); this.cpu = lerp(this.cpu, Math.min(c, 120), 0.06); this.nq++; if (g.fixedScale) return; const m = this.modo;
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
  guarda() { const g = this.g; this.gT = agora(); g.opt.esc = { q: g.qname, s: +g.scale.toFixed(3), a: +this.alvo.toFixed(1) }; }
  // Percentagem da placa que o jogo está a usar, para quem quer ver os números
  get uso() { return this.gpu && this.iu < 400 ? Math.min(100, Math.round(100 * this.gpu / Math.max(this.iu, this.gpu))) : null; }
}
