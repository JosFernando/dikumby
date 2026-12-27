@echo off
title Dikumby
cd /d "%~dp0"
where node >nul 2>nul && (node servidor.mjs %* & goto fim)
where py >nul 2>nul && (py servidor.py %* & goto fim)
where python >nul 2>nul && (python servidor.py %* & goto fim)
echo Precisas do Node.js (nodejs.org) ou do Python (python.org) para jogar neste computador.
:fim
pause
