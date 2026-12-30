// Põe músicas gravadas no jogo: passa cada uma para um mp3 leve em assets/musicas, mede a batida, o princípio e o volume, e escreve js/musica/lista_discos.js.
//   FFMPEG=caminho/ffmpeg node ferramentas/discos.mjs pasta     (a pasta tem um discos.json e os ficheiros de som)
//   discos.json: [{ "ficheiro": "a.mp3", "id": "kudia", "nome": "…", "artista": "…", "g": "kuduro", "uso": "menu", "capa": "kd1", "bpm": 138, "kb": 72 }]
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { estima } from '../js/musica/batida.js';
const jogo = join(dirname(fileURLToPath(import.meta.url)), '..'), pasta = process.argv[2], ff = process.env.FFMPEG || 'ffmpeg', fora = join(jogo, 'assets/musicas');
const TIPICO = { kuduro: 138, kizomba: 90, semba: 108, afrohouse: 121, tarraxinha: 82, kazukuta: 112, rebita: 104, quilapanga: 122, rap: 88 };
const corre = (a, max = 2e8) => { const r = spawnSync(ff, ['-hide_banner', '-loglevel', 'error', '-y', ...a], { maxBuffer: max }); if (r.status !== 0) throw new Error(String(r.stderr || r.error).slice(0, 400)); return r.stdout; };
if (!pasta || !existsSync(join(pasta, 'discos.json'))) { console.error('Falta a pasta com o discos.json'); process.exit(1); }
mkdirSync(fora, { recursive: true }); const L = [], fica = new Set(); let total = 0;
for (const d of JSON.parse(readFileSync(join(pasta, 'discos.json'), 'utf8'))) {
  const de = join(pasta, d.ficheiro); if (!/^[a-z0-9_]{2,24}$/.test(d.id)) throw new Error('id: ' + d.id); const kb = d.kb || 72, sinal = createHash('sha1').update(readFileSync(de)).update(String(kb)).digest('hex').slice(0, 8), nome = `${d.id}-${sinal}.mp3`, para = join(fora, nome);
  /* silêncio do princípio e do fim fora, sem dados pessoais nem etiquetas lá dentro */ if (!existsSync(para)) corre(['-i', de, '-map', '0:a:0', '-map_metadata', '-1', '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', kb + 'k', '-joint_stereo', '1', para]);
  const raw = corre(['-i', para, '-ar', '8000', '-ac', '1', '-f', 'f32le', '-']), a = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.byteLength & ~3))), dur = +(a.length / 8000).toFixed(2), e = estima(a.subarray(0, 8000 * 90), 8000, d.bpm || TIPICO[d.g] || 110), kbs = statSync(para).size;
  const bpm = d.bpm && Math.abs(e.bpm - d.bpm) > d.bpm * 0.03 ? d.bpm : e.bpm; L.push({ id: d.id, nome: d.nome, artista: d.artista || '', ...(d.g ? { g: d.g } : {}), ...(d.uso ? { uso: d.uso } : {}), ...(d.capa ? { capa: d.capa } : {}), bpm: +bpm.toFixed(2), off: +e.off.toFixed(3), dur, ganho: +Math.min(2, Math.max(0.1, 10 ** ((-19.5 - e.db) / 20))).toFixed(3), som: 'assets/musicas/' + nome }); fica.add(nome); total += kbs;
  console.log(d.id.padEnd(14), (d.g || d.uso).padEnd(11), `${dur} s  ${e.bpm} bpm  ${(kbs / 1024).toFixed(0)} KB`);
}
for (const n of readdirSync(fora)) if (/\.mp3$/.test(n) && !fica.has(n)) rmSync(join(fora, n));
const p = join(jogo, 'js/musica/lista_discos.js'), t = readFileSync(p, 'utf8'); writeFileSync(p, t.slice(0, t.indexOf('export const LISTA')) + 'export const LISTA = [\n' + L.map(d => '  ' + JSON.stringify(d) + ',\n').join('') + '];\n'); console.log(`${L.length} músicas, ${(total / 1048576).toFixed(2)} MB`);
