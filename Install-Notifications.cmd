@echo off
cd /d "%~dp0"
echo Optional developer component / Componente facoltativo - .NET 11 SDK + Windows Developer Mode / Modalita sviluppatore
dotnet publish listener\Listener.csproj -c Release -r win-x64 --self-contained true -o ListenerPackage
if errorlevel 1 goto end
copy /y listener\AppxManifest.xml ListenerPackage\
copy /y listener\*.png ListenerPackage\
powershell.exe -NoProfile -Command "Add-AppxPackage -Register (Resolve-Path '.\ListenerPackage\AppxManifest.xml').Path -ErrorAction Stop"
:end
pause
