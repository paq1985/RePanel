param(
    [Parameter(Mandatory=$true)][string]$Key,
    [Parameter(Mandatory=$true)][string]$Title,
    [string]$Message = '',
    [string]$Source = 'Local script',
    [int]$Port = 8765
)
$headers = @{'X-RePanel-Request'='1'; 'X-RePanel-Notify-Key'=$Key}
$json = ConvertTo-Json -Compress @{source=$Source; title=$Title; message=$Message}
Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/notify" -Method Post -ContentType 'application/json; charset=utf-8' -Headers $headers -Body ([System.Text.Encoding]::UTF8.GetBytes($json))
