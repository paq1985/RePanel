@echo off
setlocal
cd /d "%~dp0"
if exist "portable\app\RePanel.exe" cd portable
if not exist "app\RePanel.exe" (
  echo Prima avvia AVVIA-WIFI.cmd / First run AVVIA-WIFI.cmd
  pause
  exit /b 1
)
app\RePanel.exe --ai-setup
if errorlevel 1 (
  pause
  exit /b 1
)
start "" "GUIDA-IA.txt"
start "" explorer.exe "%CD%\AI-Setup"
