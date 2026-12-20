@echo off
chcp 65001 >nul
echo ===================================================
echo   HABTRACK (Experiencia) — Android APK Derleyici
echo ===================================================

set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"

cd /d "%~dp0frontend"

REM Eski public APK dosyasini dist/ icine gomulmemesi icin gecici temizle
if exist "public\HabTrack-mvp.apk" del /q "public\HabTrack-mvp.apk"

echo [1/4] Web paketi derleniyor (Vite + TypeScript)...
call npm.cmd run build
if errorlevel 1 goto :error

echo [2/4] Capacitor Android senkronizasyonu yapiliyor...
call npx.cmd cap sync android
if errorlevel 1 goto :error

echo [3/4] Gradle ile APK olusturuluyor...
cd android
call gradlew.bat assembleDebug --no-daemon
if errorlevel 1 goto :error

cd /d "%~dp0"
echo [4/4] HabTrack-mvp.apk kopyalaniyor...
copy /y "frontend\android\app\build\outputs\apk\debug\app-debug.apk" "HabTrack-mvp.apk" >nul
copy /y "frontend\android\app\build\outputs\apk\debug\app-debug.apk" "frontend\public\HabTrack-mvp.apk" >nul

echo.
echo BASARILI! Yeni APK hazir: %~dp0HabTrack-mvp.apk
pause
exit /b 0

:error
echo.
echo HATA: Derleme sirasinda bir sorun olustu.
pause
exit /b 1
