param([switch]$Lan, [int]$Port = 8765)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$project = Join-Path (Get-Location) 'src/RePanel.Host/RePanel.Host.csproj'
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    throw 'Install the .NET 11 SDK first: https://dotnet.microsoft.com/download/dotnet/11.0'
}
if ($Port -lt 1024 -or $Port -gt 65535) { throw 'Port must be between 1024 and 65535.' }
$argsList = @('--port', $Port)
if ($Lan) { $argsList += '--lan' }
dotnet run --project $project -- @argsList
exit $LASTEXITCODE
