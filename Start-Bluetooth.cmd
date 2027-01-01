@echo off
cd /d "%~dp0"
echo Bluetooth PAN - Use RePanel.exe for guided setup / Usa RePanel.exe per la guida.
if exist "RePanel.exe" (
  start "" "RePanel.exe" --pan
  exit /b 0
)
if exist "app\RePanel.exe" (
  app\RePanel.exe --bluetooth
) else if exist "runtime\dotnet.exe" (
  runtime\dotnet.exe app\RePanel.dll --bluetooth
) else (
  dotnet run --project src\RePanel.Host -c Release -- --bluetooth
)
pause
