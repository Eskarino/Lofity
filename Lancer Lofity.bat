@echo off
title Lofity
cd /d "%~dp0"
where npm >nul 2>nul || (echo Node.js est introuvable : installe-le depuis https://nodejs.org & pause & exit /b 1)
if not exist node_modules (
  echo Premiere installation, patiente un instant...
  call npm install || (pause & exit /b 1)
)
echo La musique s ouvre dans ton navigateur. Ferme cette fenetre pour l arreter.
call npm run dev
pause
