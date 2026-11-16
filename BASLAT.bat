@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Bilye Arenasi
if exist "node\node.exe" (
  set "ARENA_NODE=%~dp0node\node.exe"
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo Node.js bulunamadi. Hazir Windows paketini indirin veya Node.js 22 LTS kurun.
    start "" "https://nodejs.org/"
    pause
    exit /b 1
  )
  set "ARENA_NODE=node"
)
if not exist "node_modules\three\package.json" (
  echo Kutuphaneler kuruluyor. Ilk acilista internet gerekir.
  call npm install --omit=dev
  if errorlevel 1 (
    echo Kurulum basarisiz. Internet baglantisini kontrol edin.
    pause
    exit /b 1
  )
)
start "" /b powershell -NoProfile -Command "$u='http://127.0.0.1:8787'; for($i=0;$i -lt 40;$i++){try{Invoke-WebRequest ($u+'/config') -UseBasicParsing -TimeoutSec 1 | Out-Null; Start-Process $u; break}catch{Start-Sleep -Milliseconds 500}}"
"%ARENA_NODE%" server.mjs
pause
