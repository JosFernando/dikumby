@echo off
chcp 65001 >nul
title Dikumby com amigos
cd /d "%~dp0"
where node >nul 2>nul && (node servidor.mjs --amigos %* & goto fim)
echo Para jogar com amigos ou no telemovel precisas do Node.js neste computador: nodejs.org
:fim
pause
