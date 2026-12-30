// Os programas da placa gráfica, feitos no arranque por trás do menu. Num portátil com Windows são, da primeira vez, mais de um minuto de contas:
//  · fazem-se até quatro ao mesmo tempo, conforme os núcleos da máquina, os maiores primeiro (com dezenas ao mesmo tempo o driver da Intel vai-se
//    abaixo e perde-se a imagem; nos telemóveis, com menos memória, vai um de cada vez);
//  · o Chrome só guarda no disco um programa que acabe de se fazer enquanto a placa está a atender a página. Com a página à espera de braços cruzados
//    o programa usa-se e perde-se, e quem volta paga tudo outra vez. Perguntar logo por ele guardava-o, mas congelava o ecrã inteiro. Por isso,
//    quando um está para acabar, dá-se à placa trabalho miúdo: copiar sempre os mesmos 256 KB para o mesmo sítio;
//  · enquanto se espera adianta-se o que se faz com vagar (vagar.js);
//  · começam mal há materiais, com a cidade ainda a erguer-se: quem chama dá uma fila viva ({ L, fim }) e vai lá pondo os que descobre.
import { vagar } from './vagar.js';
// Segundos que leva cada um num portátil vulgar, pelo nome do material. Só interessa a ordem de grandeza: a pressa de cada máquina mede-se pelo caminho
const PESO = [[/^gente/, 9], [/^vao/, 6], [/^facade/, 5], [/^ground/, 3.4], [/^car(false|true)$/, 3], [/^water/, 2], [/^carfalsel|^pessoa/, 1.9], [/^terrain/, 1.6], [/^carvidro|^sign|^cartaz|^quadro/, 1.4], [/^sala/, 3]];
export const pesa = (k, miudo) => PESO.find(p => p[0].test(k))?.[1] ?? (miudo ? 0.07 : 0.9);
const NAV = globalThis.navigator || {}, CHROME = !!NAV.userAgentData?.brands?.some(b => b.brand === 'Chromium'), BOLSO = /Android|iPhone|iPad|Mobile/.test(NAV.userAgent || ''), /* os iPhones têm folga para mais: ficavam um quarto de minuto à espera com o menu já aberto */ CABEM = BOLSO ? /iPhone|iPad/.test(NAV.userAgent) ? 3 : (NAV.deviceMemory || 0) >= 8 ? 2 : 1 : Math.max(1, Math.min(4, (NAV.hardwareConcurrency || 4) >> 1));
let canal = null, volta = null; const vez = () => new Promise(f => { if (!canal) { canal = new MessageChannel(); canal.port1.onmessage = () => { const v = volta; volta = null; v?.(); }; } volta = f; canal.port2.postMessage(0); }), pausa = ms => new Promise(f => setTimeout(f, ms));

class Miudo {
  constructor(gl) { this.gl = gl; this.d = new Uint8Array(1 << 18); this.b = gl.createBuffer(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.b); gl.bufferData(gl.COPY_WRITE_BUFFER, this.d, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); }
  da(ms) { const { gl, d } = this, t = performance.now(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.b); do for (let i = 0; i < 48; i++) gl.bufferSubData(gl.COPY_WRITE_BUFFER, 0, d); while (performance.now() - t < ms); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); gl.flush(); }
  fim() { this.gl.deleteBuffer(this.b); this.d = null; }
}

// fila: [{ f, k, miudo }], em que f pede ao three.js o programa de um objecto e k é o nome do material. anda(0..1) para a barra; deixa() verdadeiro larga
// tudo a meio (os que já começaram acabam-se sozinhos). Falso se a imagem se perdeu
export async function programas(r, fila, { anda, deixa, juntos, vivo } = {}) {
  const gl = r.getContext(), par = gl.getExtension('KHR_parallel_shader_compile'), ja = new Set(r.info.programs.map(p => p.id)), V = [], aberta = () => !!vivo && !vivo.fim, cabem = () => par ? juntos || (BOLSO && aberta() && (NAV.deviceMemory || 4) >= 4 ? 2 : CABEM) : 1; let ritmo = 1, m = null, falta = 0, tudo = 0;
  const entra = L => { for (const q of L) { q.peso = pesa(q.k, q.miudo); falta += q.peso; tudo += q.peso; } return L; }; fila = [...entra(fila)].sort((a, b) => b.peso - a.peso);
  try {
    while (fila.length || V.length || vivo?.L.length || aberta()) {
      if (gl.isContextLost()) return false; if (deixa?.()) return true; if (vivo?.L.length) fila = [...fila, ...entra(vivo.L.splice(0))].sort((a, b) => b.peso - a.peso); if (!fila.length && !V.length) { await pausa(25); continue; } const t0 = performance.now(), cabe = cabem();
      while (fila.length && V.length < cabe && performance.now() - t0 < 8) { const q = fila.shift(), n = V.length; q.f(); for (const p of r.info.programs) if (!ja.has(p.id)) { ja.add(p.id); V.push({ p, t: performance.now(), peso: V.length > n ? 0 : q.peso, T: q.peso }); } if (V.length === n) falta -= q.peso; }
      for (let i = V.length; i--;) { const v = V[i], s = (performance.now() - v.t) / 1000; if (par && s < 90 && !gl.getProgramParameter(v.p.program, par.COMPLETION_STATUS_KHR)) continue; if (s > 0.15 && v.T > 0.3) ritmo += (s / v.T - ritmo) * 0.4; V.splice(i, 1); falta -= v.peso; v.p.getUniforms(); v.p.getAttributes(); /* deixadas para o primeiro desenho, estas perguntas prendiam o jogo mais de um décimo de segundo */ }
      (vivo?.anda || anda)?.(1 - falta / (tudo || 1)); if (!V.length) { await vez(); continue; }
      const t = performance.now(), perto = CHROME && par && !aberta() && V.some(v => t - v.t > (v.T < 0.2 ? 8 : v.T * ritmo * 600)); if (perto) { (m ||= new Miudo(gl)).da(9); await vez(); } else if (aberta()) await pausa(12); else { vagar.faz(6); await (performance.now() - t > 3 ? vez() : pausa(4)); }
    }
  } finally { m?.fim(); } return true;
}
