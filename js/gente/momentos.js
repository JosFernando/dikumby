// Momentos com alguém da rua: tirar uma fotografia lado a lado, dançar no tempo, uma discussão que passa das palavras.
import * as THREE from 'three';
import { POSE, noCorpo } from './poses.js';
import * as F from './falas.js';
import { Guia, Ritmo } from './guia.js';
import { G as FG } from '../physics.js';
import { clamp, damp } from '../util.js';
import { el } from '../nucleo.js';
import { zona } from '../bairros.js';
const { sin, cos, hypot, atan2, PI, min, max, floor } = Math, pick = a => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const POSES_FOTO = [POSE.acena, POSE.guarda, POSE.festeja, POSE.aponta, 0, POSE.ri, POSE.canta];

export class Momentos {
  constructor(G) { this.G = G; this.g = G.g; this.album = []; }
  // Direcção com mais espaço à frente a partir de um ponto: { yaw, d }
  espaco(x, y, z, yaw0, quer = 3.6) { let yaw = yaw0, m = -1, D = quer; for (let k = 0; k < 12; k++) { const a = yaw0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.5236, h = this.g.phys.cast(x, y + 1.35, z, sin(a), 0, cos(a), quer + 0.4, FG.RAY_STATIC), d = h ? h.timeOfImpact - 0.4 : quer, s = min(d, quer) - k * 0.06; if (s > m) { m = s; yaw = a; D = min(d, quer); } } return { yaw, d: D }; }
  // Clarão, som e cartão com a imagem do que se está a ver agora
  dispara(txt, seg = 5.5) {
    const g = this.g, H = document.querySelector('#hud'), a = g.audio, f = el('div', 'gente-clarao'); document.body.append(f); setTimeout(() => f.remove(), 700); a.burst?.(0.05, 5200, 1800, 0.25, 'bandpass'); a.burst?.(0.09, 2400, 700, 0.2, 'bandpass', 0.9, 0.07);
    const c = el('canvas'); c.width = 420; c.height = 279; if (!window.__leve) try { g.draw(0); const s = g.renderer?.domElement || document.querySelector('canvas'), k = c.width / c.height, w = min(s.width, s.height * k), h = w / k; c.getContext('2d').drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 0, 0, c.width, c.height); } catch (e) { g.n.erro('foto', e); }
    this.cartao?.remove(); const q = this.cartao = el('figure', 'gente-foto'); q.append(c, el('figcaption', '', txt)); H.append(q); setTimeout(() => q.classList.add('sai'), seg * 1000); setTimeout(() => q.remove(), seg * 1000 + 600); this.album.unshift({ c, txt }); if (this.album.length > 12) this.album.pop(); g.stats.fotos = (g.stats.fotos || 0) + 1; return q;
  }
  // Fotografia lado a lado: escolhe-se a pose e dispara-se
  async foto(e) {
    const { g, G } = this, n = g.n, J = g.player, p = G.pes.de(e), guia = new Guia(g); let fim = false, mira = null; if (e.gone || !n.comeca('foto', () => { fim = true; G.olho.solta(guia); guia.larga(); mira?.remove(); if (!e.gone) { e.fixo = fx; e.naoOlha = false; e.fita = null; e.larga(); e.t = 0; e.wt = 2.5; } })) return false; const fx = e.fixo; e.fixo = e.naoOlha = true;
    const c0 = g.camera.position, s = this.espaco(e.pos.x, e.pos.y, e.pos.z, atan2(c0.x - e.pos.x, c0.z - e.pos.z)), a = s.yaw, rx = cos(a), rz = -sin(a); let l = (J.pos.x - e.pos.x) * rx + (J.pos.z - e.pos.z) * rz >= 0 ? 1 : -1; if (g.phys.cast(e.pos.x, e.pos.y + 0.8, e.pos.z, rx * l, 0, rz * l, 1, FG.RAY_STATIC)) l = -l;
    const senta = !!e.senta, px = e.pos.x + rx * l * 0.58, pz = e.pos.z + rz * l * 0.58; guia.liga(); guia.vai(px, pz, a); let ip = p.idade === 'kota' ? 1 : 0; guia.pose = POSES_FOTO[ip]; if (!e.senta) { e.st = 'idle'; e.t = 0; e.wt = 1e9; e.face = false; e.fita = { x: e.pos.x + sin(a) * 9, z: e.pos.z + cos(a) * 9 }; if (!e.cesto || e.semCesto) e.gesto(p.idade === 'kota' ? 0 : p.feitio === 'vaidoso' ? POSE.guarda : p.feitio === 'alegre' ? POSE.festeja : POSE.acena, 1e9); }
    const M = V((e.pos.x + px) / 2, e.pos.y, (e.pos.z + pz) / 2), D = clamp(s.d, 1.7, 3.5), cy = senta ? 0.85 : 1.06, fov = clamp(Math.atan((senta ? 0.95 : 1.16) / D) * 114.6, 34, 64); G.olho.usa((P, A) => { P.set(M.x + sin(a) * D, M.y + cy + 0.22, M.z + cos(a) * D); A.set(M.x, M.y + cy, M.z); return fov; }, guia, 0.9);
    mira = el('div', 'gente-mira'); document.querySelector('#hud').append(mira); const I = g.input; let t = 0, conta = 0; await G.cada(dt => { if (fim || e.gone || e.st === 'rag' || J.st === 'rag') return true; t += dt; if (!conta) { const d = (I.pressed('KeyD', 'ArrowRight') ? 1 : 0) - (I.pressed('KeyA', 'ArrowLeft') ? 1 : 0); if (d) { ip = (ip + d + POSES_FOTO.length) % POSES_FOTO.length; guia.pose = POSES_FOTO[ip]; g.audio.ui?.(0); } g.hud.prompt('<b>A</b> <b>D</b> Mudar a pose · <b>E</b> Fotografar'); if (t > 0.9 && I.pressed('KeyE', 'Enter', 'M0') || t > 22) { I.hit.KeyE = I.hit.M0 = 0; conta = 1.9; } } else { const v = Math.ceil(conta / 0.63); if (mira.textContent !== String(v)) { mira.textContent = v; g.audio.tone?.(880, 880, 0.07, 0.08, 'triangle'); } conta -= dt; if (conta <= 0) return true; } });
    if (fim || e.gone || e.st === 'rag') { n.acaba(); return false; } mira.remove(); const z = zona(e.pos.x, e.pos.z)?.[0], nm = p.sabe ? G.pes.chama(p, false) : p.idade === 'kota' ? 'Uma kota' : 'Uma pessoa'; this.dispara(`${G.conv.nome} e ${p.sabe ? nm : (p.f === 'f' ? 'uma amiga nova' : 'um amigo novo')}${z ? ' · ' + z : ''}`); G.pes.muda(e, 0.5, 'foto'); e.gesto(POSE.ri, 2); await n.espera(1.1); g.vida.fala.diz(e, G.conv.linha(F.FOTO.fim, e), 3.4); await n.espera(0.5); n.acaba(); return true;
  }
  // ---------- Dança: kuduro frente a frente, ou kizomba a par com respeito ----------
  async dancaCom(e) {
    const N = this.g.n.m.noite; if (N) { const M = { x: e.pos.x, z: e.pos.z }; this.G.olham(e, 'plateia'); const r = await N.comPessoa(e); return r === null ? false : this.dancou(e, r, M); }
    const { g, G } = this, n = g.n, J = g.player, p = G.pes.de(e), guia = new Guia(g), mus = n.m.musica?.batida?.(), par = mus ? /kizomba|semba|rebita|zouk|merengue/i.test(mus.genero || '') : p.idade !== 'jovem'; let fim = false, R = null; const fx = e.fixo;
    if (e.gone || !n.comeca('danca', () => { fim = true; R?.fecha(); G.olho.solta(guia); guia.larga(); if (!e.gone) { e.fixo = fx; e.aposPose = null; e.danca = false; e.larga(); e.t = 0; e.wt = 2.5; e.face = true; n.daqui(2.4, () => { e.face = false; }); } })) return false;
    e.fixo = true; e.st = 'idle'; e.t = 0; e.wt = 1e9; e.face = false; e.fita = null; e.larga(); e.sp = 0; const a0 = atan2(J.pos.x - e.pos.x, J.pos.z - e.pos.z), s = par ? 0.235 : 0.78, M = { x: (J.pos.x + e.pos.x) / 2, z: (J.pos.z + e.pos.z) / 2, a: a0 }, bpm = mus?.bpm || (par ? 94 : 136), J1 = p.f === 'f'; let b = 0, tom = 0, nivel = 0.75; guia.liga(); const ac = this.espaco(M.x, e.pos.y, M.z, atan2(g.camera.position.x - M.x, g.camera.position.z - M.z), 4); let gira = ac.yaw; G.olho.usa((P, A, dt) => { gira += dt * 0.16; const D = par ? 3.1 : 4.1; P.set(M.x + sin(gira) * D, e.pos.y + 1.5, M.z + cos(gira) * D); A.set(M.x, e.pos.y + 0.98, M.z); return 42; }, guia, 1.1);
    const lugar = (dt, k) => { const x = M.x + sin(M.a) * s, z = M.z + cos(M.a) * s; if (k) { J.pos.x = damp(J.pos.x, x, 9, dt); J.pos.z = damp(J.pos.z, z, 9, dt); J.yaw = M.a + PI; } e.pos.x = damp(e.pos.x, M.x - sin(M.a) * s, 6, dt); e.pos.z = damp(e.pos.z, M.z - cos(M.a) * s, 6, dt); e.yaw = e.yaw + Math.atan2(sin(M.a - e.yaw), cos(M.a - e.yaw)) * min(1, dt * 6); };
    guia.vai(M.x + sin(a0) * s, M.z + cos(a0) * s, a0 + PI, 1.6); let t = 0; await G.cada(dt => { t += dt; lugar(dt, false); return fim || e.gone || (guia.la && t > 0.5) || t > 3; }); if (fim || e.gone) { n.acaba(); return false; }
    // quem guia é o par: a outra pessoa se for homem, o jogador se for mulher
    e.gesto(par ? (J1 ? POSE.par : POSE.guia) : POSE.danca, 1e9); guia.pose = par ? (J1 ? POSE.guia : POSE.par) : POSE.danca; const T = Array.from({ length: par ? 10 : 14 }, () => 'E'); R = new Ritmo(g, { teclas: T, bpm, cada: par ? 2 : 2, ini: 5, titulo: par ? 'Kizomba · E no tempo' : 'Kuduro · E no tempo' }); g.hud.hint('<b>E</b> quando a bola chega ao aro', 5, 'Toca em Agora quando a bola chega ao aro'); G.olham(e, 'plateia'); let palmas = 0;
    e.aposPose = (c) => { if (par) noCorpo(c, J1 ? POSE.par : POSE.guia, 1, g.time, 0.3, b); }; await G.cada(dt => {
      if (fim || e.gone || e.st === 'rag' || J.st === 'rag') return true; const q = floor(b); b += dt * bpm / 60; guia.batida = b; if (!n.m.musica?.batida?.()) { if (floor(b) !== q || !tom) { tom = 1; this.toca(par, 60 / bpm / 4, floor(b)); } } if (par) { M.a += dt * 0.34; lugar(dt, true); } else { M.a += dt * 0.12 * sin(b * 0.2); lugar(dt, false); J.yaw = M.a + PI; }
      g.hud.prompt('<b>E</b> Agora'); const r = R.update(dt); if (r !== null) { nivel = clamp(nivel + (r ? 0.12 : -0.28), 0.25, 1); if (!r && !par) { guia.pose = POSE.olha; n.daqui(0.35, () => { if (guia.on) guia.pose = POSE.danca; }); } if (R.seguidos === 5 && !palmas) { palmas = 1; for (const o of g.peds.emRedor(M.x, M.z, 9)) if (o !== e && o.st === 'idle' && !o.senta && (!o.cesto || o.semCesto)) o.gesto(POSE.aplaude, 4); } } return R.fim;
    }); if (fim || e.gone || e.st === 'rag') { if (!fim) n.acaba(); return false; } g.stats.dancas = (g.stats.dancas || 0) + 1; n.acaba(); return this.dancou(e, R.nota > 0.45, M);
  }
  dancou(e, bom, M) { const { g, G } = this, L = bom ? F.DANCA.bom : F.DANCA.mau; G.pes.muda(e, bom ? 0.7 : 0.15, 'dancou'); e.gesto(bom ? POSE.aplaude : POSE.ri, 2.4); g.vida.fala.diz(e, G.conv.linha(L, e), 3.4); if (bom) G.reac.assiste(M.x, M.z, 3, e, POSE.aplaude); return bom; }
  // Bater com a mão numa caixa: só quando não há música a tocar
  toca(par, s, b) { const a = this.g.audio, K = q => a.tone?.(150, 48, 0.13, 0.26, 'sine', q * s), C = (q, v = 0.12) => a.burst?.(0.05, 2600, 900, v, 'bandpass', 1.2, q * s), H = q => a.burst?.(0.025, 8000, 6000, 0.05, 'highpass', 0.7, q * s); if (par) { if (b % 2 === 0) { K(0); C(3); } else { C(2); K(2); H(0); } H(2); } else { K(0); if (b % 2 === 0) C(3, 0.15); else { C(2, 0.15); } H(2); } }
  // ---------- Passar das palavras ----------
  briga(e) {
    const { g, G } = this, n = g.n, J = g.player, p = G.pes.de(e), c = n.m.combate; if (e.gone || e.officer || e.st === 'rag' || e.gr) return; if (e.roda) g.peds.sai(e); G.reac.assiste(e.pos.x, e.pos.z, 4, e); if (c?.hostil) { e.wt = 3; e.face = false; e.larga(); c.hostil(e, { alvo: J, estilo: p.feitio === 'timido' ? 'medroso' : 'rua', forca: 0.4 + Math.random() * 0.25, coragem: G.pes.traco(p, 1) }); return; }
    // sem o módulo das lutas: aproxima-se, dá um empurrão, larga duas palavras e vai-se embora
    let t = 0, fez = 0; e.st = 'idle'; e.t = 0; e.wt = 1e9; e.larga(); e.lider = null; if (e.cesto && !e.semCesto) { g.vida.fala.diz(e, 'Só não te abraço por causa da bacia!', 3); e.wt = 1; return; } e.ia = (q, dt) => {
      t += dt; const x = J.pos.x - e.pos.x, z = J.pos.z - e.pos.z, d = hypot(x, z), a = atan2(x, z); if (J.car || d > 9 || t > 6 || g.dying) { e.ia = null; e.larga(); e.t = 0; e.wt = 0.5; g.peds.volta(e, true); return null; } if (!fez && d > 0.95) { if (!e.pq) e.gesto(POSE.discute, 4); return { tx: x, tz: z, sp: 2.4, k: 9 }; } if (!fez) { fez = t; e.larga(); if (e._b) e.b.a.punch = 1; const f = 5.2; J.vel.x += sin(a) * f; J.vel.z += cos(a) * f; J.cam.shake = 0.5; g.audio.hit?.(); g.audio.voz?.('esforco', e.pos.x, e.pos.y + 1.5, e.pos.z, e.mulher ? 1.2 : 0.9); return { yaw: a, k: 12 }; }
      if (t - fez > 0.5 && !e.pq && t - fez < 1.5) { e.gesto(POSE.discute, 1.8); g.vida.fala.diz(e, G.conv.linha(F.PROVOCA.gozo, e), 2.6); } if (t - fez > 2.4) { e.ia = null; e.larga(); e.t = 0; e.wt = 0.2; g.peds.volta(e, true); return null; } return { yaw: a, k: 9 }; };
  }
}
