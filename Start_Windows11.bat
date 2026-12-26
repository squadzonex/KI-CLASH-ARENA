@echo off
title KI CLASH ARENA - TikTok Live Server (Windows 11)
cd /d "%~dp0"

echo =====================================================
echo   KI CLASH ARENA - Local Windows 11 Live Server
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

echo [2/3] Menyiapkan build aplikasi terbaru...
call npm run build
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Gagal menjalankan npm run build.
  pause
  exit /b 1
)

echo [3/3] Menjalankan server lokal di port 3000...
echo.
echo   - Buka di Browser PC     : http://localhost:3000
echo   - Browser Source TikTok  : http://localhost:3000/?live=1
echo   - Auto-Connect TikTok    : http://localhost:3000/?live=1^&tiktok=@username_anda
echo   - Chroma Key Hijau       : http://localhost:3000/?live=1^&bg=chroma
echo   - Latar Transparan       : http://localhost:3000/?live=1^&bg=transparent
echo.
echo Biarkan jendela ini tetap terbuka selama siaran TikTok Live berlangsung.
echo.

set NODE_ENV=production
call npx tsx server.ts
pause
