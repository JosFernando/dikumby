// As duas versões do jogo: computador e telemóvel. computador.html e telemovel.html trazem só o seu ecrã, os seus comandos
// e as suas definições; index.html serve para as duas e escolhe pelo aparelho. Em qualquer delas o jogador pode trocar no título.
// Este ficheiro tem de ser o primeiro a carregar: tira da página o que é da outra versão antes de alguém lá mexer.
const D = document.documentElement, KEY = 'dikumby-versao', certa = v => v === 'telemovel' || v === 'computador' ? v : null, propria = certa(D.dataset.versao);
const guardada = () => { try { return certa(localStorage.getItem(KEY)); } catch { return null; } };
const aparelho = () => { const u = navigator.userAgent, dedo = matchMedia('(pointer:coarse)').matches, rato = matchMedia('(any-pointer:fine)').matches; return navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(u) || (dedo && !rato) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'telemovel' : 'computador'; };
// A página de fora: no telemóvel o jogo vive dentro da moldura de telemovel.html, que o mantém deitado
export const FORA = (() => { try { return parent !== window && parent.__deitado ? parent : window; } catch { return window; } })();
// Onde o jogo está na internet, para mandar aos amigos a partir da cópia do computador
export const SITIO = 'https://dikumby.vercel.app';
export const VERSAO = propria || certa(new URLSearchParams(location.search).get('v')) || guardada() || aparelho(), TEL = VERSAO === 'telemovel', OPT = TEL ? 'optTel' : 'optPc';
D.dataset.versao = VERSAO; for (const e of document.querySelectorAll(TEL ? '.so-pc' : '.so-tel')) e.remove();
// Muda de versão sem perder a sala nem o progresso, que é o mesmo nas duas
export function trocaVersao() { const o = TEL ? 'computador' : 'telemovel', s = new URLSearchParams(location.search); s.delete('v'); const t = s.toString(); if (propria) { FORA.location.href = `${o}.html${t ? '?' + t : ''}`; return; } try { localStorage.setItem(KEY, o); location.reload(); } catch { s.set('v', o); location.search = s.toString(); } }
