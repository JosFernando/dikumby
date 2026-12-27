// Servidor do Dikumby, sem dependências: entrega os ficheiros do jogo e faz de ponte entre jogadores.
//   node servidor.mjs            só responde a este computador
//   node servidor.mjs --amigos   abre também à rede local (Wi-Fi de casa), com código de sala
import http from 'node:http';
import { createHash, randomInt } from 'node:crypto';
import { appendFileSync, createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { basename, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const arg = n => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1];
const root = fileURLToPath(new URL('.', import.meta.url)), amigos = process.argv.includes('--amigos'), abre = !process.argv.includes('--sem-navegador');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.flac': 'audio/flac', '.weba': 'audio/webm' };
const MAX = 8, sala = amigos ? arg('sala') || String(randomInt(1000, 10000)) : '';
const local = ip => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
const caseira = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
// Só endereços da rede de casa: nunca um endereço público, uma VPN ou uma placa virtual
const redes = () => arg('endereco') ? [arg('endereco')] : Object.entries(networkInterfaces()).flatMap(([n, L]) => /vethernet|virtualbox|vmware|wsl|docker|hyper-v|tailscale|zerotier/i.test(n) ? [] : L.filter(a => (a.family === 'IPv4' || a.family === 4) && !a.internal && caseira(a.address)).map(a => [/wi-?fi|wlan|wireless/i.test(n) ? 0 : 1, a.address])).sort((a, b) => a[0] - b[0]).map(a => a[1]);
const hosts = new Set(); let porta = +process.argv.slice(2).find(a => /^\d+$/.test(a)) || 8123, casa = [];

// ---------- Ficheiros ----------
const PUBLICO = /^((index|computador|telemovel|telemovel-jogo)\.html|telemovel\.webmanifest|LEIA-ME\.txt|(css|js|vendor|assets)[\\/].+)$/;
// A morada sem nome de página dá a versão certa a cada aparelho. Um iPad apresenta-se como um Mac: index.html vê se há dedos
function pagina(q, u) { const a = q.headers['user-agent'] || '', v = u.searchParams.get('v'), n = v === 'telemovel' || v === 'computador' ? v : /Android|iPhone|iPod|iPad|Mobile/i.test(a) ? 'telemovel' : /Macintosh/.test(a) ? 'index' : 'computador'; return existsSync(join(root, n + '.html')) ? n + '.html' : 'index.html'; }
function ficheiros(q, r) {
  if (!hosts.has(q.headers.host)) { r.writeHead(421).end(); return; }
  let u; try { u = new URL(q.url, 'http://x'); } catch { r.writeHead(400).end(); return; }
  if (u.pathname === '/rede') { const eu = local(q.socket.remoteAddress) || !casa.length, ok = eu || u.searchParams.get('sala') === sala; r.writeHead(200, { 'Content-Type': T['.json'], 'Cache-Control': 'no-store' }).end(JSON.stringify({ mare: 1, amigos, max: MAX, ...(ok ? { sala, moradas: casa.map(a => `http://${a}:${porta}/?sala=${sala}`), gente: gente.size } : { fechada: true }) })); return; }
  if (u.pathname.startsWith('/musicas/')) return musicas(q, r, u); if (u.pathname === '/opiniao') return opiniao(q, r);
  let p; try { p = normalize(join(root, decodeURIComponent(u.pathname))); } catch { r.writeHead(400).end(); return; }
  const base = root.endsWith(sep) ? root : root + sep; if (!p.startsWith(base)) { r.writeHead(403).end(); return; } if (p.endsWith(sep)) { p += pagina(q, u); r.setHeader('Vary', 'User-Agent'); } if (!PUBLICO.test(p.slice(base.length))) { r.writeHead(404).end('Não encontrado'); return; }
  try { const s = statSync(p); if (!s.isFile()) throw 0; const e = `"${s.size.toString(36)}-${s.mtimeMs.toString(36)}"`; if (q.headers['if-none-match'] === e) { r.writeHead(304).end(); return; } r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream', 'Content-Length': s.size, 'Cache-Control': 'no-cache', ETag: e, 'X-Content-Type-Options': 'nosniff' }); if (q.method === 'HEAD') r.end(); else createReadStream(p).pipe(r); } catch { r.writeHead(404).end('Não encontrado'); }
}

// Opiniões escritas no jogo: juntam-se ao ficheiro opinioes.txt, nesta pasta. Só de uma página deste servidor, uma por segundo e até 1 MB ao todo
let opT = 0; const limpo = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, ' ').trim().slice(0, n);
function opiniao(q, r) {
  const f = join(root, 'opinioes.txt'), sai = n => r.writeHead(n, { 'Content-Type': T['.json'], 'Cache-Control': 'no-store' }).end('{}'); if (q.method !== 'POST') return sai(405); if (q.headers.origin !== 'http://' + q.headers.host) return sai(403); if (Date.now() - opT < 1000) return sai(429); opT = Date.now(); const L = []; let n = 0;
  q.on('data', b => { n += b.length; if (n > 6000) q.destroy(); else L.push(b); }); q.on('end', () => { try { const o = JSON.parse(Buffer.concat(L).toString('utf8')), e = Math.max(0, Math.min(5, o.e | 0)), novo = !existsSync(f); if (!novo && statSync(f).size > 1e6) return sai(507); appendFileSync(f, `${novo ? '\ufeffOpiniões escritas no Dikumby\r\n\r\n' : ''}${new Date().toLocaleString('pt-PT')} | ${e ? '★'.repeat(e) + '☆'.repeat(5 - e) : 'sem estrelas'} | ${limpo(o.k, 14)} | ${limpo(o.n, 14) || 'sem nome'} | ${o.d === 't' ? 'telemóvel' : 'computador'}${o.l ? ' | ' + limpo(o.l, 40) : ''}\r\n${limpo(o.x, 500) || '(sem texto)'}\r\n\r\n`); sai(200); } catch { if (!r.headersSent) sai(400); } }); q.on('error', () => {});
}

// Pasta «musicas»: os ficheiros de som que o dono do computador lá puser tocam no rádio do jogo. São só dele: este
// caminho só responde ao próprio computador, nunca à rede, mesmo quando se joga com amigos. Aceita pedidos aos bocados (Range).
const SOM = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba)$/i, ESTANTE = join(root, 'musicas');
function musicas(q, r, u) {
  const nada = () => r.writeHead(404, { 'Cache-Control': 'no-store' }).end('Não encontrado'); if (!local(q.socket.remoteAddress)) return nada();
  if (u.pathname === '/musicas/lista.json') { let L = []; try { L = readdirSync(ESTANTE, { withFileTypes: true }).filter(f => f.isFile() && SOM.test(f.name)).slice(0, 200).map(f => { const s = statSync(join(ESTANTE, f.name)); return { ficheiro: f.name, bytes: s.size, data: Math.round(s.mtimeMs) }; }); } catch { /* sem pasta, sem músicas */ } r.writeHead(200, { 'Content-Type': T['.json'], 'Cache-Control': 'no-store' }).end(JSON.stringify(L)); return; }
  let n; try { n = decodeURIComponent(u.pathname.slice(9)); } catch { return nada(); } if (n !== basename(n) || n.includes('\\') || n.includes('\0') || !SOM.test(n)) return nada();
  try {
    const p = join(ESTANTE, n), s = statSync(p); if (!s.isFile()) return nada(); const e = `"${s.size.toString(36)}-${s.mtimeMs.toString(36)}"`, h = { 'Content-Type': T[extname(n).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', ETag: e, 'X-Content-Type-Options': 'nosniff' }, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (!m && q.headers['if-none-match'] === e) { r.writeHead(304).end(); return; } let a = 0, b = s.size - 1;
    if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, s.size - +m[2]); if (a > b || a >= s.size) { r.writeHead(416, { 'Content-Range': `bytes */${s.size}` }).end(); return; } h['Content-Range'] = `bytes ${a}-${b}/${s.size}`; r.writeHead(206, { ...h, 'Content-Length': b - a + 1 }); } else r.writeHead(200, { ...h, 'Content-Length': s.size });
    if (q.method === 'HEAD') { r.end(); return; } const f = createReadStream(p, { start: a, end: b }); f.on('error', () => r.destroy()); r.on('close', () => f.destroy()); f.pipe(r);
  } catch { if (!r.headersSent) nada(); else r.destroy(); }
}

// ---------- Ponte entre jogadores (WebSocket, RFC 6455) ----------
const gente = new Map(), falhas = new Map(); let prox = 1;
const trama = (op, b) => { const n = b.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : Buffer.from([0x80 | op, 126, n >> 8, n & 255]); return Buffer.concat([h, b]); };
const manda = (c, o) => { if (c.s.writable && c.s.writableLength < 65536) c.s.write(trama(1, Buffer.from(JSON.stringify(o)))); };
const todos = (o, menos) => { for (const c of gente.values()) if (c !== menos) manda(c, o); };
function ligar(q, s) {
  const nega = (n, t) => { s.end(`HTTP/1.1 ${n} ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); }; s.on('error', () => s.destroy());
  let u; try { u = new URL(q.url, 'http://x'); } catch { return nega(400, 'Bad Request'); } const ip = s.remoteAddress, k = q.headers['sec-websocket-key'], agora = Date.now();
  // A página tem de vir deste mesmo servidor: outra página aberta no navegador não entra
  if (u.pathname !== '/rede' || !k || q.headers['sec-websocket-version'] !== '13' || !hosts.has(q.headers.host) || q.headers.origin !== 'http://' + q.headers.host) return nega(403, 'Forbidden');
  if (sala && !(local(ip) && casa.length && !local(casa[0])) && u.searchParams.get('sala') !== sala) { const f = falhas.get(ip) || { n: 0, t: agora }; if (agora - f.t > 60000) { f.n = 0; f.t = agora; } f.n++; falhas.set(ip, f); return nega(f.n > 5 ? 429 : 401, 'Unauthorized'); }
  const f = falhas.get(ip); if (f && f.n > 5 && agora - f.t < 60000) return nega(429, 'Too Many Requests');
  if (gente.size >= MAX) return nega(503, 'Full');
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); s.setNoDelay(true); s.setTimeout(0);
  const c = { id: 'j' + prox++, s, e: null, vivo: agora, n: 0, t: agora }; gente.set(c.id, c); manda(c, { t: 'ola', id: c.id, todos: [...gente.values()].filter(o => o !== c && o.e).map(o => ({ id: o.id, e: o.e })) });
  let buf = Buffer.alloc(0); const sai = () => { if (!gente.delete(c.id)) return; todos({ t: 'fora', id: c.id }); s.destroy(); }; c.sai = sai; s.on('close', sai); s.on('end', sai);
  s.on('data', d => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    while (buf.length >= 2) {
      const op = buf[0] & 15, fim = buf[0] & 128, masc = buf[1] & 128; let n = buf[1] & 127, o = 2; if (!fim || !masc || n === 127) return sai(); if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } if (n > 1400) return sai(); if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), b = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n); const t = Date.now(); c.vivo = t;
      if (op === 8) { s.end(trama(8, Buffer.alloc(0))); return sai(); } if (op === 9) { s.write(trama(10, b)); continue; } if (op !== 1) continue;
      if (t - c.t > 1000) { c.t = t; c.n = 0; } if (++c.n > 40) continue; let e; try { e = JSON.parse(b); } catch { continue; } if (!e || typeof e !== 'object' || Array.isArray(e)) continue; c.e = e; todos({ t: 'e', id: c.id, e }, c);
    }
  });
}
setInterval(() => { const t = Date.now(); for (const c of [...gente.values()]) { if (t - c.vivo > 25000) c.sai(); else if (c.s.writable) c.s.write(trama(9, Buffer.alloc(0))); } }, 8000).unref();

// ---------- Arranque ----------
const escuta = (ip, p) => new Promise((ok, no) => { const s = http.createServer(ficheiros); s.on('upgrade', ligar); s.once('error', no); s.listen(p, ip, () => { s.off('error', no); s.on('error', () => {}); hosts.add(`${ip}:${p}`); if (local(ip)) hosts.add(`localhost:${p}`); ok(s); }); });
for (let k = 0; ; k++) { try { await escuta('127.0.0.1', porta); break; } catch (e) { if (e.code !== 'EADDRINUSE' || k > 40) throw e; porta++; } }
if (amigos) { for (const ip of redes()) { if (local(ip)) { casa.push(ip); continue; } try { await escuta(ip, porta); casa.push(ip); } catch (e) { console.log(`  (não consegui abrir ${ip}: ${e.code})`); } } }
const u = `http://127.0.0.1:${porta}/${amigos ? '?amigos=1' : ''}`; console.log(`\n  Dikumby está a correr em ${u}`);
if (amigos) {
  if (!casa.length) console.log('\n  Não encontrei uma rede Wi-Fi ou de cabo. Liga este computador à rede e abre outra vez.');
  else { const m = `http://${casa[0]}:${porta}/?sala=${sala}`; console.log(`\n  No telemóvel e nos computadores dos amigos, ligados à MESMA rede Wi-Fi,\n  aponta a câmara ao código ou escreve a morada:\n\n      ${m}\n`); try { const { qr } = await import('./js/qr.mjs'), Q = qr(m), at = (x, y) => Q[y]?.[x] ? 1 : 0; for (let y = -2; y < Q.length + 2; y += 2) { let l = '      '; for (let x = -2; x < Q.length + 2; x++) l += [['█', '▀'], ['▄', ' ']][at(x, y)][at(x, y + 1)]; console.log(l); } } catch { /* sem desenho, fica a morada */ } console.log(`\n  Código da sala: ${sala}   Lugares: ${MAX}\n  Só funciona dentro desta rede. Se o Windows perguntar, permite o acesso.`); }
}
console.log('\n  Fecha esta janela para terminar.\n');
if (abre) exec(process.platform === 'win32' ? `start "" "${u}"` : process.platform === 'darwin' ? `open "${u}"` : `xdg-open "${u}"`);
