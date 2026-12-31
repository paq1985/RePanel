@echo off
cd /d "%~dp0"
dotnet publish src\RePanel.Host -c Release -r win-x64 --self-contained true -o portable\app
if errorlevel 1 exit /b 1
copy /y Start-RePanel.cmd portable\
copy /y Start-Bluetooth.cmd portable\
copy /y BLUETOOTH.md portable\
copy /y README.md portable\
copy /y LICENSE portable\
