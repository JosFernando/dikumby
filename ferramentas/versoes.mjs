// Faz computador.html e telemovel-jogo.html a partir de index.html: cada página leva só o que é da sua versão.
// telemovel.html é escrita à mão: é a moldura que tem telemovel-jogo.html dentro e o mantém deitado.
//   node ferramentas/versoes.mjs            escreve as duas páginas
//   node ferramentas/versoes.mjs --confere  só diz se estão em dia (sai com 1 se não estiverem)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const raiz = new URL('../', import.meta.url), VAZIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SINAL = /<!--[\s\S]*?-->|<(script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const tem = (atributos, classe) => (/(?:^|\s)class=(?:"([^"]*)"|'([^']*)')/.exec(atributos)?.slice(1).find(Boolean) || '').split(/\s+/).includes(classe);
// Tira os elementos com a classe da outra versão, com tudo o que levam dentro
export function tira(html, classe) {
  let fora = '', de = 0, fundo = 0, nome = '', inicio = 0; for (const m of html.matchAll(SINAL)) {
    if (!m[3]) continue; const t = m[3].toLowerCase(), fecha = m[2] === '/', so = VAZIOS.has(t) || m[4].endsWith('/');
    if (!fundo) { if (fecha || !tem(m[4], classe)) continue; inicio = m.index; if (so) { fora += html.slice(de, inicio); de = m.index + m[0].length; continue; } nome = t; fundo = 1; continue; }
    if (t !== nome || so) continue; fundo += fecha ? -1 : 1; if (!fundo) { fora += html.slice(de, inicio); de = m.index + m[0].length; }
  } if (fundo) throw new Error(`<${nome}> sem fim`); return (fora + html.slice(de)).replace(/^[ \t]+\n/gm, '').replace(/\n{3,}/g, '\n\n');
}
export function paginas(html) {
  const faz = (v, outra) => { const h = tira(html, outra).replace(/<html\b([^>]*)>/, (_, a) => `<html${a.replace(/\sdata-versao="[^"]*"/, '')} data-versao="${v}">`).replace(/<!doctype html>\n?/i, m => m.trimEnd() + `\n<!-- Feita por ferramentas/versoes.mjs a partir de index.html: muda-se lá, não aqui -->\n`); if (!h.includes(`data-versao="${v}"`)) throw new Error('página sem <html>'); return h; };
  return { 'computador.html': faz('computador', 'so-tel'), 'telemovel-jogo.html': faz('telemovel', 'so-pc') };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const P = paginas(readFileSync(new URL('index.html', raiz), 'utf8')); let mal = 0; for (const [n, h] of Object.entries(P)) { const u = new URL(n, raiz), igual = existsSync(u) && readFileSync(u, 'utf8') === h; if (process.argv.includes('--confere')) { if (!igual) { mal = 1; console.log(n + ' está atrasada: corre node ferramentas/versoes.mjs'); } } else { if (!igual) writeFileSync(u, h); console.log(`${n}: ${h.length} caracteres${igual ? ', já estava em dia' : ''}`); } } process.exit(mal);
}
