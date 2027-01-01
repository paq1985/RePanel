@echo off
setlocal
cd /d "%~dp0"
set "RP_LANG="
if not exist "%LOCALAPPDATA%\RePanel\language.txt" (
  choice /C IE /M "RePanel - Italiano [I] / English [E]"
  if errorlevel 3 goto failed
  if errorlevel 2 (set "RP_LANG=en") else (set "RP_LANG=it")
)
if defined RP_LANG (
  if not exist "%LOCALAPPDATA%\RePanel" mkdir "%LOCALAPPDATA%\RePanel"
  >"%LOCALAPPDATA%\RePanel\language.txt" echo %RP_LANG%
)
set "RP_LANG="
set /p RP_LANG=<"%LOCALAPPDATA%\RePanel\language.txt"
if /I "%RP_LANG%"=="it" (set "DOTNET_CLI_UI_LANGUAGE=it") else (set "DOTNET_CLI_UI_LANGUAGE=en")
if exist "portable\RePanel.exe" if exist "portable\app\RePanel.exe" if exist "portable\AVVISI-IA.txt" goto launch
if exist portable (
  if /I "%RP_LANG%"=="it" (echo Cartella portable incompleta o precedente. Rinominala e riprova.) else (echo Rename the incomplete or previous portable folder and retry.)
  goto failed
)
dotnet run --project tests\Pairing -c Release || goto failed
call Build-Windows.cmd || goto failed
:launch
start "" "%CD%\portable\RePanel.exe"
exit /b 0
:failed
if /I "%RP_LANG%"=="it" (echo Avvio interrotto. Verifica gli errori sopra e la presenza di .NET SDK 11.) else (echo Startup failed. Check the errors above and .NET 11 SDK.)
pause
exit /b 1
