@echo off
title KI CLASH ARENA - TikTok LIVE Studio Server (Windows 11)
cd /d "%~dp0"

echo =====================================================
echo   KI CLASH ARENA - Windows 11 Live Server
echo =====================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js belum terpasang!
  echo Silakan unduh dan pasang Node.js v22 LTS dari: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] Menginstal dependensi pertama kali...
  call npm install
  if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Gagal menjalankan npm install.
    pause
    exit /b 1
  )
)

set "NEED_BUILD=0"
if /I "%~1"=="--rebuild" set "NEED_BUILD=1"
if not exist "dist\index.html" set "NEED_BUILD=1"
if not exist "dist-server\server.mjs" set "NEED_BUILD=1"

if "%NEED_BUILD%"=="1" (
  echo [2/3] Menyiapkan build aplikasi produksi...
  call npm run build
  if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Gagal menjalankan npm run build.
    pause
    exit /b 1
  )
) else (
  echo [2/3] Build produksi siap (gunakan --rebuild jika habis update kode).
)

echo [3/3] Menjalankan server lokal di port 3000...
echo.
echo   - Buka di Browser / App  : http://localhost:3000
echo   - Browser Source TikTok  : http://localhost:3000/?live=1
echo   - Auto-Connect TikTok    : http://localhost:3000/?live=1^&tiktok=@username_anda
echo   - Chroma Key Hijau       : http://localhost:3000/?live=1^&bg=chroma
echo   - Latar Transparan       : http://localhost:3000/?live=1^&bg=transparent
echo   - Hemat CPU (30 FPS)     : http://localhost:3000/?live=1^&fps=30
echo   - Bridge TikFinity WS    : ws://localhost:8081
echo.
echo Biarkan jendela ini tetap terbuka selama siaran TikTok Live berlangsung.
echo.

REM Buka jendela app desktop Microsoft Edge / Chrome setelah server siap (opsional non-blocking)
start "" /min powershell -NoProfile -WindowStyle Hidden -Command ^
  "Start-Sleep -Seconds 2; " ^
  "$url = 'http://localhost:3000'; " ^
  "$edge = '${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe'; " ^
  "$edge2 = '${env:ProgramFiles}\Microsoft\Edge\Application\msedge.exe'; " ^
  "$chrome = '${env:ProgramFiles}\Google\Chrome\Application\chrome.exe'; " ^
  "if (Test-Path $edge) { Start-Process $edge -ArgumentList ('--app=' + $url + ' --window-size=440,860') } " ^
  "elseif (Test-Path $edge2) { Start-Process $edge2 -ArgumentList ('--app=' + $url + ' --window-size=440,860') } " ^
  "elseif (Test-Path $chrome) { Start-Process $chrome -ArgumentList ('--app=' + $url + ' --window-size=440,860') } " ^
  "else { Start-Process $url }"

node dist-server\server.mjs --prod
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo [INFO] Server berhenti dengan kode error %ERRORLEVEL%.
)
pause
