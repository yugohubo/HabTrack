@echo off
chcp 65001 >nul
echo ===========================================================
echo   HABTRACK (Experiencia) — v1.0.0 Release APK Derleyici
echo ===========================================================

set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"

cd /d "%~dp0frontend"

REM Idempotent derleme: public icinde eski APK kalmissa dist icine gomulmemesi icin temizle
if exist "public\*.apk" del /q "public\*.apk"

echo [1/4] Web paketi derleniyor (TypeScript + Vite)...
call npm.cmd run build
if errorlevel 1 goto :error

echo [2/4] Capacitor Android senkronizasyonu yapiliyor...
call npx.cmd cap sync android
if errorlevel 1 goto :error

echo [3/4] Gradle ile R8-optimize ve imzali Release APK uretiliyor...
cd android
call gradlew.bat assembleRelease --no-daemon
if errorlevel 1 goto :error

cd /d "%~dp0"
echo [4/4] HabTrack-v1.0.0.apk kok dizine kopyalaniyor...
copy /y "frontend\android\app\build\outputs\apk\release\app-release.apk" "HabTrack-v1.0.0.apk" >nul
if errorlevel 1 goto :error

echo.
echo BASARILI! Dagitim paketi hazir: %~dp0HabTrack-v1.0.0.apk
pause
exit /b 0

:error
echo.
echo HATA: Release APK derlemesi sirasinda bir sorun olustu.
pause
exit /b 1
