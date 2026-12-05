#Requires -Version 7.0
<#
.SYNOPSIS
    Check the single-origin dashboard, native gRPC dependency, and SignalR WebSocket stream.
    Does not change robot state or run benchmarks. Also accepts a local published host URL.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [Uri]$BaseUrl
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($BaseUrl.Scheme -notin @('http', 'https') -or $BaseUrl.AbsolutePath -ne '/' -or $BaseUrl.Query -or $BaseUrl.Fragment -or $BaseUrl.UserInfo) {
    throw 'BaseUrl phải là origin http(s), ví dụ https://mission-control-host.example.azurecontainerapps.io.'
}

$origin = $BaseUrl.GetLeftPart([UriPartial]::Authority)
$websocket = [System.Net.WebSockets.ClientWebSocket]::new()
$timeout = $null

function Send-HubMessage {
    param([string]$Json)
    $bytes = [Text.Encoding]::UTF8.GetBytes($Json + [char]30)
    [void]$websocket.SendAsync(
        [ArraySegment[byte]]::new($bytes),
        [System.Net.WebSockets.WebSocketMessageType]::Text,
        $true, $timeout.Token
    ).GetAwaiter().GetResult()
}

function Receive-HubMessage {
    $buffer = [byte[]]::new(8192)
    $message = [System.IO.MemoryStream]::new()
    try {
        do {
            $frame = $websocket.ReceiveAsync([ArraySegment[byte]]::new($buffer), $timeout.Token).GetAwaiter().GetResult()
            if ($frame.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
                throw 'SignalR đóng WebSocket trước khi trả kết quả.'
            }
            $message.Write($buffer, 0, $frame.Count)
            if ($message.Length -gt 1MB) { throw 'SignalR response vượt giới hạn smoke test.' }
        } while (-not $frame.EndOfMessage)
        return [Text.Encoding]::UTF8.GetString($message.ToArray())
    }
    finally { $message.Dispose() }
}

try {
    # Wake both apps; the first dependency check can time out during a cold start.
    $ready = $false
    for ($attempt = 1; $attempt -le 30; $attempt++) {
        try {
            $health = Invoke-RestMethod "$origin/health/ready" -TimeoutSec 15
            if ($health.status -eq 'ready' -and $health.robotId -eq 'R1') { $ready = $true; break }
        }
        catch {
            if ($attempt -eq 30) { throw }
        }
        Start-Sleep -Seconds 2
    }
    if (-not $ready) { throw 'DemoHost chưa sẵn sàng sau khi chờ cold start.' }
    Write-Host '[PASS] Readiness: DemoHost -> native gRPC -> DemoService'

    $html = Invoke-WebRequest "$origin/" -TimeoutSec 15
    if ($html.Content -notmatch '<title>gRPC Mission Control</title>') { throw 'Không tìm thấy dashboard HTML.' }
    $assetPaths = [regex]::Matches($html.Content, '(?:src|href)="(/assets/[^\"]+)"')
    if ($assetPaths.Count -eq 0) { throw 'Không tìm thấy production JS/CSS assets.' }
    foreach ($asset in $assetPaths) {
        $null = Invoke-WebRequest "$origin$($asset.Groups[1].Value)" -TimeoutSec 15
    }
    $null = Invoke-WebRequest "$origin/favicon.svg" -TimeoutSec 15
    $manifest = Invoke-RestMethod "$origin/recorded-benchmarks/manifest.json" -TimeoutSec 15
    if ($null -eq $manifest) { throw 'Thiếu recorded benchmark manifest.' }
    Write-Host '[PASS] React HTML, JS/CSS, favicon và recorded benchmark assets'

    $robot = Invoke-RestMethod "$origin/api/robots/R1" -TimeoutSec 15
    if ($robot.robotId -ne 'R1') { throw 'Sai payload robot.' }
    foreach ($path in @('/api/robots/R9', '/api/does-not-exist', '/hubs/does-not-exist', '/health/does-not-exist')) {
        $response = Invoke-WebRequest "$origin$path" -SkipHttpErrorCheck -TimeoutSec 15
        if ([int]$response.StatusCode -ne 404) { throw "$path phải trả 404." }
    }
    Write-Host '[PASS] API cùng origin và các route không tồn tại trả 404'

    # Direct WebSocket transport (skip negotiation), followed by a SignalR JSON handshake.
    $timeout = [System.Threading.CancellationTokenSource]::new([TimeSpan]::FromSeconds(30))
    $wsUri = [UriBuilder]::new("$origin/hubs/telemetry")
    $wsUri.Scheme = if ($BaseUrl.Scheme -eq 'https') { 'wss' } else { 'ws' }
    [void]$websocket.ConnectAsync($wsUri.Uri, $timeout.Token).GetAwaiter().GetResult()
    Send-HubMessage '{"protocol":"json","version":1}'
    $handshake = Receive-HubMessage
    if (($handshake -split [char]30)[0] -ne '{}') { throw "SignalR handshake thất bại: $handshake" }
    Send-HubMessage '{"type":4,"invocationId":"smoke","target":"WatchTelemetry","arguments":["R1"]}'
    $received = $false
    while (-not $received) {
        $payload = Receive-HubMessage
        foreach ($record in ($payload -split [char]30)) {
            if (-not $record) { continue }
            $item = $record | ConvertFrom-Json
            if ($item.type -eq 3 -or $item.type -eq 7) { throw "SignalR stream kết thúc sớm: $record" }
            if ($item.type -eq 2 -and $item.item.robot.robotId -eq 'R1') { $received = $true }
        }
    }
    Send-HubMessage '{"type":5,"invocationId":"smoke"}'
    Write-Host '[PASS] SignalR WebSocket nhận telemetry thật từ native gRPC'
}
finally {
    $websocket.Abort()
    $websocket.Dispose()
    if ($null -ne $timeout) { $timeout.Dispose() }
}
