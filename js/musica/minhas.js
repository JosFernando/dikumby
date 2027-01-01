// As músicas do jogador: ficheiros de áudio do aparelho dele, guardados só neste navegador (IndexedDB).
// Nada disto é enviado, nem aos amigos do jogo se diz sequer que o ficheiro existe. O único pedido que aqui se faz é ao próprio
// computador: a pasta «musicas» ao lado do jogo, quando é ele que o está a servir.
import { clamp } from '../util.js';
import { estante } from './discos.js';
import { estima } from './batida.js';
const BASE = 'luanda-musicas', MAX = 300e6, TOTAL = 1500e6, SOM = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|webm)$/i;
// Larga um leitor de áudio: sem o load() o navegador continua a carregar e a guardar o ficheiro até lhe apetecer
const largaLeitor = a => { if (!a) return; a.pause(); a.removeAttribute('src'); a.load(); };
const pede = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const texto = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const marca = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
// O género, se o nome do ficheiro o disser
const GEN = [[/kudur/i, 'kuduro'], [/kizomba/i, 'kizomba'], [/tarrax/i, 'tarraxinha'], [/semba/i, 'semba'], [/kazukuta/i, 'kazukuta'], [/rebita/i, 'rebita'], [/[qk]uilapanga|kilapanga/i, 'quilapanga'], [/afro\s?-?house/i, 'afrohouse'], [/\brap\b|hip.?hop/i, 'rap']], generoDe = n => GEN.find(q => q[0].test(n))?.[1] || null;
export const megas = b => b < 1e5 ? '0,1 MB' : (b / 1e6).toFixed(b < 1e7 ? 1 : 0).replace('.', ',') + ' MB';

export class Minhas {
  constructor(aoMudar) { this.L = []; this.mem = new Map(); this.db = null; this.sessao = false; this.aoMudar = aoMudar; this.pronto = this.abre(); }
  async abre() {
    try { const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('info')) d.createObjectStore('info', { keyPath: 'id' }); if (!d.objectStoreNames.contains('som')) d.createObjectStore('som'); }; this.db = await Promise.race([pede(r), new Promise((_, mal) => setTimeout(() => mal(new Error('a base não respondeu')), 5000))]); this.db.onversionchange = () => this.db.close(); const L = await pede(this.db.transaction('info').objectStore('info').getAll()); this.L = L.filter(f => f && typeof f.id === 'string' && f.minha).sort((a, b) => a.data - b.data); }
    catch (e) { this.sessao = true; this.db = null; this.motivo = String(e?.message || e); } this.aoMudar?.();
  }
  get bytes() { return this.L.reduce((s, f) => s + (f.pasta ? 0 : f.bytes || 0), 0); }
  get daCasa() { return this.L.filter(f => f.pasta); }
  acha(id) { return this.L.find(f => f.id === id); }
  async grava(f, blob) { if (!this.db) { if (blob) this.mem.set(f.id, blob); return; } const t = this.db.transaction(blob ? ['info', 'som'] : ['info'], 'readwrite'); t.objectStore('info').put(f); if (blob) t.objectStore('som').put(blob, f.id); await new Promise((ok, mal) => { t.oncomplete = ok; t.onabort = t.onerror = () => mal(t.error || new Error('não coube')); }); }
  async blob(id) { return this.mem.get(id) || (this.db ? pede(this.db.transaction('som').objectStore('som').get(id)) : null); }
  // Junta ficheiros escolhidos ou arrastados. diz(texto) vai contando; devolve { boas: [faixas], mas: [[nome, porquê]] }
  async junta(ficheiros, tipico, diz) {
    const T = [...ficheiros].slice(0, 60); /* já: a lista do navegador esvazia-se sozinha */ await this.pronto; const boas = [], mas = []; for (const F of T) {
      const nome = texto(F.name || 'música', 90); try {
        if (!(F.type || '').startsWith('audio/') && !SOM.test(F.name || '')) throw new Error('não é um ficheiro de áudio'); if (F.size > MAX) throw new Error(`é grande demais (o máximo são ${megas(MAX)})`); if (F.size < 200) throw new Error('está vazio'); if (this.bytes + F.size > TOTAL) throw new Error(`já não cabe: o limite são ${megas(TOTAL)} ao todo`); if (this.L.some(f => f.bytes === F.size && f.ficheiro === nome)) throw new Error('já cá está');
        diz?.(`A ler ${nome}…`); const dur = await this.duracao(F), f = { id: 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), minha: true, ficheiro: nome, ...this.titulo(F.name || ''), g: null, dur, bytes: F.size, data: Date.now() + boas.length, bpm: 0, off: 0, ganho: 0.5 }; diz?.(`A apanhar a batida de ${f.nome}…`); Object.assign(f, await this.analisa(F, dur, tipico));
        const tipo = F.type || 'audio/mpeg', b = F.size > 40e6 ? F.slice(0, F.size, tipo) : new Blob([await F.arrayBuffer()], { type: tipo }); try { await this.grava(f, b); } catch (e) { if (/quota|coube/i.test(e?.name + e?.message)) throw new Error('o navegador não tem espaço'); this.mem.set(f.id, b); this.sessao = true; } this.L.push(f); boas.push(f);
      } catch (e) { mas.push([nome, e?.message || 'não se consegue ler']); }
    } if (boas.length && this.db) navigator.storage?.persist?.().catch(() => {}); this.aoMudar?.(); return { boas, mas };
  }
  // A pasta «musicas» ao lado do jogo: só responde quando o jogo corre no computador de quem a encheu. Toca-se de lá, sem copiar nada
  async daPasta() {
    await this.pronto; let P = []; if (/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)) try { const r = await fetch('./musicas/lista.json', { cache: 'no-store' }); if (r.ok) P = await r.json(); } catch { /* servidor antigo, ou sem pasta */ } const vivos = new Set();
    for (const q of Array.isArray(P) ? P.slice(0, 200) : []) { const n = q?.ficheiro; if (typeof n !== 'string' || !SOM.test(n)) continue; const id = 'p_' + marca(n), url = './musicas/' + encodeURIComponent(n); let f = this.acha(id); if (!f || f.bytes !== q.bytes) { const dur = await this.duracao(null, url).catch(() => 0); if (!(dur > 1)) continue; if (f) this.L.splice(this.L.indexOf(f), 1); f = { id, minha: true, pasta: true, ficheiro: texto(n, 120), ...this.titulo(n), g: generoDe(n), dur, bytes: q.bytes, data: +q.data || 0, bpm: 0, off: 0, ganho: 0.5 }; this.L.push(f); this.grava(f).catch(() => {}); } f.url = url; vivos.add(id); }
    for (const f of this.daCasa) if (!vivos.has(f.id)) await this.apaga(f.id); if (vivos.size) { this.aoMudar?.(); setTimeout(() => this.mede(), 20000); } return this.daCasa;
  }
  // A batida e o volume de cada uma, com calma e uma só vez: ficam guardados
  async mede() { const f = this.L.find(f => f.pasta && !f.medida); if (!f) return; f.medida = true; try { const mp3 = /\.mp3$/i.test(f.ficheiro); if (mp3 || f.bytes < 3e6) { const r = await fetch(f.url, { headers: { Range: 'bytes=0-2999999' } }), b = await r.blob(); Object.assign(f, await this.analisa(new File([b.slice(0, 3e6)], f.ficheiro, { type: r.headers.get('Content-Type') || '' }), Math.min(f.dur, 400))); } } catch { /* fica com o volume do costume */ } this.grava(f).catch(() => {}); setTimeout(() => this.mede(), 5000); }
  // «Artista - Título.mp3» dá logo o nome certo
  titulo(n) { const s = texto(n.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' '), 120).replace(/^\d{1,3}\s*[-.)]\s*/, ''), i = s.search(/\s[-–—]\s/); return i > 0 ? { artista: texto(s.slice(0, i), 40), nome: texto(s.slice(i + 3), 60) || 'Sem nome' } : { artista: '', nome: texto(s, 60) || 'Sem nome' }; }
  duracao(F, url) { return new Promise((ok, mal) => { const u = url || URL.createObjectURL(F), a = document.createElement('audio'); let t = setTimeout(() => fim(0), 9000); const fim = (d, e) => { clearTimeout(t); a.onloadedmetadata = a.onerror = a.ondurationchange = null; largaLeitor(a); if (!url) URL.revokeObjectURL(u); e ? mal(e) : ok(d); }; a.preload = 'metadata'; a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) fim(a.duration); else { a.ondurationchange = () => { if (Number.isFinite(a.duration)) fim(a.duration); }; a.currentTime = 1e7; } }; a.onerror = () => fim(0, new Error('o navegador não sabe tocar este ficheiro')); a.src = u; }); }
  // Só o bastante para achar a batida e o volume: nunca mais de uns minutos de som na memória
  async analisa(F, dur, tipico = 110) { try { const mp3 = /mpeg|mp3/.test(F.type) || /\.mp3$/i.test(F.name || ''), P = mp3 && F.size > 3e6 ? F.slice(0, 3e6) : F; if (P === F && dur > 420) return { ganho: 0.5 }; const C = new OfflineAudioContext(1, 8, 8000), b = await C.decodeAudioData(await P.arrayBuffer()), n = Math.min(b.length, 8000 * 90), a = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) a[i] += d[i] / b.numberOfChannels; } await new Promise(r => setTimeout(r, 0)); const e = estima(a, 8000, tipico); return { bpm: e.bpm, off: e.off, ganho: clamp(10 ** ((-19.5 - e.db) / 20), 0.1, 2) }; } catch { return { ganho: 0.5 }; } }
  async muda(id, o) { const f = this.acha(id); if (!f) return; if (o.nome !== undefined) f.nome = texto(o.nome, 60) || f.nome; if (o.artista !== undefined) f.artista = texto(o.artista, 40); if (o.g !== undefined) f.g = o.g || null; try { await this.grava(f); } catch { /* fica só até fechar */ } this.aoMudar?.(); }
  async apaga(id) { this.L = this.L.filter(f => f.id !== id); this.mem.delete(id); if (this.db) { const t = this.db.transaction(['info', 'som'], 'readwrite'); t.objectStore('info').delete(id); t.objectStore('som').delete(id); await new Promise(r => { t.oncomplete = t.onerror = t.onabort = r; }); } this.aoMudar?.(); }
}

// Quem toca uma música, do jogo ou do jogador: { agenda, onde, volume, cala, limpa, muda }
export class Ficheiro {
  // inicio: o segundo certo onde começa, demore o que demorar a abrir. Sem ele vai pela hora de t0, como uma rádio apanhada a meio
  constructor(ctx, minhas, f, destino, { t0 = ctx.currentTime + 0.05, inicio, ganho = 1, leve = false } = {}) {
    this.ctx = ctx; this.f = f; this.minhas = minhas; this.t0 = t0; this.inicio = inicio; this.leve = leve; this.morto = this.acabou = this.perdeu = false; this.ultimo = 0; this.fimT = t0 + f.dur; this.s16 = 15 / (f.bpm || 100); this.sai = ctx.createGain(); this.sai.gain.value = ganho; this.nivel = ctx.createGain(); this.nivel.gain.value = f.ganho ?? 0.5; this.tecto = ctx.createDynamicsCompressor(); this.tecto.threshold.value = -6; this.tecto.ratio.value = 12; this.tecto.attack.value = 0.003; this.tecto.release.value = 0.12; this.nivel.connect(this.tecto).connect(this.sai).connect(destino); this.st = () => { if (!this.a || !this.no) return; if (ctx.state === 'running') { if (!this.morto && !this.a.ended) this.a.play().catch(() => {}); } else this.a.pause(); }; ctx.addEventListener?.('statechange', this.st); this.carrega();
  }
  traz() { return this.f.disco ? estante.blob(this.f) : this.minhas.blob(this.f.id); }
  async carrega() {
    try { const b = this.f.url ? null : await this.traz(); if (this.morto) return; if (!b && !this.f.url) { this.perdeu = true; return; } const u = this.u = this.f.url || URL.createObjectURL(b), a = this.a = document.createElement('audio'); a.preload = 'auto'; a.loop = !!this.f.cama; a.src = u; await new Promise((ok, mal) => { a.oncanplay = ok; a.onerror = () => mal(new Error('som')); setTimeout(ok, 6000); }); a.oncanplay = a.onerror = null; if (this.morto) return; const ja = this.inicio ?? this.ctx.currentTime - this.t0; if (ja > (this.inicio === undefined ? 0.4 : 0) && ja < this.f.dur - 1) a.currentTime = ja; else if (ja < 0) await new Promise(r => setTimeout(r, -ja * 1000)); if (this.morto) return; this.no = this.ctx.createMediaElementSource(a); this.no.connect(this.nivel); try { await a.play(); } catch (e) { if (e.name !== 'AbortError') throw e; /* a página escondeu-se agora mesmo: continua quando voltar */ } if (this.morto) return; this.toca = 1; this.t0 = this.ctx.currentTime - a.currentTime; this.fimT = this.f.cama ? Infinity : this.t0 + (Number.isFinite(a.duration) ? a.duration : this.f.dur); }
    catch { if (this.morto) return; if (!await this.emprestado()) this.perdeu = true; }
  }
  // Se o navegador não deixa tocar pelo caminho normal, descodifica (só ficheiros pequenos)
  async emprestado() { try { const b = await this.traz(); if (!b || b.size > 12e6) return false; const q = await this.ctx.decodeAudioData(await b.arrayBuffer()); if (this.morto) return true; const s = this.s = this.ctx.createBufferSource(); s.buffer = q; s.loop = !!this.f.cama; s.connect(this.nivel); const ja = this.inicio ?? Math.max(0, this.ctx.currentTime - this.t0); s.start(0, Math.min(ja, q.duration - 0.1)); this.no?.disconnect(); this.no = null; largaLeitor(this.a); this.a = null; this.toca = 1; this.t0 = this.ctx.currentTime - ja; this.fimT = this.f.cama ? Infinity : this.t0 + q.duration; return true; } catch { return false; } }
  agenda() { if (this.toca && !this.acabou && (this.a ? this.a.ended || this.a.error /* estragado a meio: segue para a próxima */ : this.ctx.currentTime > this.fimT)) { this.acabou = true; this.fimT = this.ctx.currentTime; } }
  onde(t) { const seg = !this.toca && this.inicio !== undefined ? this.inicio : this.a ? this.a.currentTime + (t - this.ctx.currentTime) : t - this.t0, x = Math.max(0, seg - (this.f.off || 0)) / this.s16; return { passo: Math.floor(x) & 15, fase: x / 4 % 1, compasso: Math.floor(x / 16), seg }; }
  volume(v, k = 0.08) { if (v === this.uv || !Number.isFinite(v)) return; this.uv = v; this.sai.gain.setTargetAtTime(v, this.ctx.currentTime, k); }
  muda(d) { this.sai.disconnect(); this.sai.connect(d); }
  // Um DJ puxa o prato: a altura muda com a velocidade, e custa menos ao telemóvel do que esticar o som
  vel(r) { const a = this.a; if (!a || Math.abs(a.playbackRate - r) < 4e-4) return; a.preservesPitch = false; a.playbackRate = r; }
  salta(seg) { if (!this.toca) { this.inicio = clamp(seg, 0, this.f.dur - 0.5); return; } if (!this.a) return; this.a.currentTime = clamp(seg, 0, this.f.dur - 0.5); this.t0 = this.ctx.currentTime - this.a.currentTime; this.fimT = this.t0 + this.f.dur; }
  cala(seg = 0.25) { if (this.morto) return; this.morto = this.acabou = true; this.volume(0, seg / 4); this.fimT = this.ctx.currentTime + seg * 1.5; }
  limpa(t) { if (t < this.fimT + (this.morto ? 0 : 0.4)) return false; this.morto = true; this.ctx.removeEventListener?.('statechange', this.st); try { this.s?.stop(); } catch { /* já parou */ } this.no?.disconnect(); this.sai.disconnect(); largaLeitor(this.a); if (this.u && !this.f.url) URL.revokeObjectURL(this.u); this.a = null; return true; }
}
