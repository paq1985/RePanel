@echo off
cd /d "%~dp0"
echo PC only / Solo PC - http://127.0.0.1:8765
if exist "app\RePanel.exe" (
  app\RePanel.exe
) else if exist "runtime\dotnet.exe" (
  runtime\dotnet.exe app\RePanel.dll
) else (
  dotnet run --project src\RePanel.Host -c Release --
)
pause
