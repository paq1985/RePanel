@echo off
cd /d "%~dp0"
echo Componente facoltativo per sviluppatori. Richiede SDK .NET 11 e modalita sviluppatore Windows.
dotnet publish listener\Listener.csproj -c Release -r win-x64 --self-contained true -o ListenerPackage
if errorlevel 1 goto end
copy /y listener\AppxManifest.xml ListenerPackage\
copy /y listener\*.png ListenerPackage\
powershell.exe -NoProfile -Command "Add-AppxPackage -Register (Resolve-Path '.\ListenerPackage\AppxManifest.xml').Path -ErrorAction Stop"
:end
pause
