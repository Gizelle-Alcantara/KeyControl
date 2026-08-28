@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Instale o Node.js 24 ou superior e abra este arquivo novamente.
 echo Site oficial: https://nodejs.org
 pause
 exit /b 1
)
node local/start.mjs
pause
