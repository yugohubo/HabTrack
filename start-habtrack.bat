@echo off
cd /d "%~dp0frontend"
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
echo ===================================================
echo   HABTRACK // EXPERIENCIA DEV SERVER (FRONTEND)
echo   Ayni Wi-Fi agindaki telefonundan Network URL ile
echo   acip "Ana Ekrana Ekle" diyebilirsin.
echo ===================================================
call "%LOCALAPPDATA%\Programs\nodejs\npm.cmd" run dev
pause
