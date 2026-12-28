@echo off
title KI CLASH ARENA - Installer Windows 11
cd /d "%~dp0"

echo =====================================================
echo   KI CLASH ARENA - Installer Sekali Klik Windows 11
echo =====================================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js belum terpasang di Windows 11 ini!
  echo Silakan unduh dan pasang Node.js v22 LTS dari: https://nodejs.org
  echo Setelah selesai install Node.js, jalankan kembali Install_Windows11.bat.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -v') do echo Node.js terdeteksi: %%v
echo.

echo [1/3] Menginstal dependensi aplikasi...
call npm install
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Gagal menjalankan npm install. Pastikan koneksi internet aktif.
  pause
  exit /b 1
)

echo.
echo [2/3] Membangun aplikasi produksi (UI + Server Windows 11)...
call npm run build
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Gagal menjalankan npm run build.
  pause
  exit /b 1
)

echo.
echo [3/3] Membuat shortcut Desktop "KI CLASH ARENA"...
set "APP_DIR=%~dp0"
set "APP_DIR=%APP_DIR:~0,-1%"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\KI CLASH ARENA.lnk');" ^
  "$s.TargetPath = '%APP_DIR%\Start_Windows11.bat';" ^
  "$s.WorkingDirectory = '%APP_DIR%';" ^
  "$ico = '%APP_DIR%\public\favicon.ico';" ^
  "if (Test-Path $ico) { $s.IconLocation = $ico };" ^
  "$s.Description = 'Jalankan KI CLASH ARENA untuk TikTok LIVE Studio';" ^
  "$s.Save()" >nul 2>nul

echo.
echo =====================================================
echo   INSTALASI SELESAI!
echo   - Shortcut Desktop: KI CLASH ARENA
echo   - Atau klik dua kali: Start_Windows11.bat
echo   - URL TikTok LIVE Studio: http://localhost:3000/?live=1
echo =====================================================
echo.
set /p RUNNOW=Jalankan KI CLASH ARENA sekarang? (Y/N): 
if /I "%RUNNOW%"=="Y" call "%~dp0Start_Windows11.bat"
exit /b 0
