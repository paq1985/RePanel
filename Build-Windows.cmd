@echo off
setlocal
cd /d "%~dp0"
if exist portable (
  echo Move the existing portable folder / Sposta la cartella portable esistente.
  exit /b 1
)
dotnet publish src\RePanel.Host -c Release -r win-x64 --self-contained true -p:DebugType=None -o portable\app || exit /b 1
dotnet publish ble -c Release -r win-x64 --self-contained true -p:DebugType=None -o portable\ble || exit /b 1
dotnet build launcher -c Release || exit /b 1
copy /y launcher\bin\Release\net48\RePanel.exe portable\ || exit /b 1
for %%F in (Start-RePanel.cmd Start-Bluetooth.cmd BLUETOOTH.md NOTIFICHE.md GUIDA-WIFI.txt SETUP-EN.txt CONFIGURA-IA.cmd GUIDA-IA.txt README.md LICENSE RePanel-Demo.html Install-Notifications.cmd) do (
  copy /y %%F portable\ || exit /b 1
)
copy /y GUIDA-IA.txt portable\AVVISI-IA.txt || exit /b 1
mkdir portable\AI-Browser || exit /b 1
copy /y AI-Browser\* portable\AI-Browser\ || exit /b 1
mkdir portable\listener || exit /b 1
for %%F in (Listener.csproj Program.cs AppxManifest.xml Small.png Store.png Tile.png) do (
  copy /y listener\%%F portable\listener\ || exit /b 1
)
mkdir portable\docs || exit /b 1
copy /y docs\Studio.png portable\docs\ || exit /b 1
mkdir portable\scripts || exit /b 1
copy /y scripts\send-notification.ps1 portable\scripts\ || exit /b 1
copy /y scripts\task.py portable\scripts\ || exit /b 1
exit /b 0
