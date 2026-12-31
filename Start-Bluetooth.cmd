@echo off
cd /d "%~dp0"
echo Bluetooth PAN - prima collega il PC al tethering Bluetooth. HTTPS richiesto.
if exist "app\RePanel.exe" (
  app\RePanel.exe --bluetooth
) else if exist "runtime\dotnet.exe" (
  runtime\dotnet.exe app\RePanel.dll --bluetooth
) else (
  dotnet run --project src\RePanel.Host -c Release -- --bluetooth
)
pause
