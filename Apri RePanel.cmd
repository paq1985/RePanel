@echo off
setlocal
cd /d "%~dp0"
if exist "portable\AVVISI-IA.txt" if exist "portable\RePanel.exe" if exist "portable\app\RePanel.exe" (
  start "" "%CD%\portable\RePanel.exe"
  exit /b 0
)
dotnet --list-sdks 2>nul | findstr /B /R "11\. 12\." >nul
if errorlevel 1 (
  echo Per questa versione di prova serve .NET SDK 11.
  echo This test version requires .NET SDK 11.
  echo https://dotnet.microsoft.com/download/dotnet/11.0
  pause
  exit /b 1
)
echo Preparazione del primo avvio. Attendi qualche minuto.
echo Preparing RePanel for the first time. Please wait.
call AVVIA-WIFI.cmd
