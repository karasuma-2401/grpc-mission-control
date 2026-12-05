<#
.SYNOPSIS
    Non-destructive smoke verification of a running gRPC Mission Control stack
    (DemoService HTTP/2+TLS, DemoHost gateway & health, Vite proxy, favicon, and recorded manifest).
    Does NOT mutate robot mission state and does NOT run heavy benchmarks.
#>
[CmdletBinding()]
param(
    [int]$ServicePort = 7101,
    [int]$HostPort = 5100,
    [int]$WebPort = 5173
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$handler = [System.Net.Http.SocketsHttpHandler]::new()
$handler.UseProxy = $false
$client = [System.Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(8)

$results = [System.Collections.Generic.List[object]]::new()

function Invoke-Check {
    param(
        [string]$Name,
        [scriptblock]$Action
    )
    try {
        $detail = & $Action
        $results.Add([pscustomobject]@{ Check = $Name; Status = "PASS"; Detail = $detail })
        Write-Host ("[PASS] {0} — {1}" -f $Name, $detail) -ForegroundColor Green
    }
    catch {
        $results.Add([pscustomobject]@{ Check = $Name; Status = "FAIL"; Detail = $_.Exception.Message })
        Write-Host ("[FAIL] {0} — {1}" -f $Name, $_.Exception.Message) -ForegroundColor Red
    }
}

function Send-Get {
    param([string]$Url, [bool]$ExactHttp2 = $false)
    $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get, $Url)
    if ($ExactHttp2) {
        $req.Version = [System.Net.HttpVersion]::Version20
        $req.VersionPolicy = [System.Net.Http.HttpVersionPolicy]::RequestVersionExact
    }
    try {
        $resp = $client.SendAsync($req).GetAwaiter().GetResult()
        $body = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $status = [int]$resp.StatusCode
        $ver = $resp.Version.ToString()
        $resp.Dispose()
        return [pscustomobject]@{ Status = $status; Version = $ver; Body = $body }
    }
    finally {
        $req.Dispose()
    }
}

try {
    Write-Host "=== gRPC Mission Control — Live Stack Smoke Test ===" -ForegroundColor Cyan

    Invoke-Check "Ports listening (7101, 5100, 5173)" {
        $missing = @()
        foreach ($p in @($ServicePort, $HostPort, $WebPort)) {
            $c = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
            if ($null -eq $c) { $missing += $p }
        }
        if ($missing.Count -gt 0) { throw "Ports not listening: $($missing -join ', ')" }
        return "All 3 ports listening"
    }

    Invoke-Check "DemoService /health/live (HTTP/2 + TLS)" {
        $r = Send-Get -Url "https://localhost:$ServicePort/health/live" -ExactHttp2 $true
        if ($r.Status -ne 200) { throw "Expected HTTP 200, got $($r.Status)" }
        return "HTTP $($r.Status) over HTTP/$($r.Version)"
    }

    Invoke-Check "DemoHost /health/live" {
        $r = Send-Get -Url "http://localhost:$HostPort/health/live"
        if ($r.Status -ne 200) { throw "Expected HTTP 200, got $($r.Status)" }
        return "HTTP $($r.Status)"
    }

    Invoke-Check "DemoHost /health/ready (native gRPC -> DemoService)" {
        $r = Send-Get -Url "http://localhost:$HostPort/health/ready"
        if ($r.Status -ne 200) { throw "Expected HTTP 200, got $($r.Status): $($r.Body)" }
        return "HTTP $($r.Status) — dependency ready"
    }

    Invoke-Check "Gateway Unary GET /api/robots/R1" {
        $r = Send-Get -Url "http://localhost:$HostPort/api/robots/R1"
        if ($r.Status -ne 200) { throw "Expected HTTP 200, got $($r.Status)" }
        $obj = $r.Body | ConvertFrom-Json
        if ($obj.robotId -ne "R1") { throw "Expected robotId=R1, got $($obj.robotId)" }
        return "robotId=$($obj.robotId), status=$($obj.status), seq=$($obj.sequence)"
    }

    Invoke-Check "Gateway Invalid ID GET /api/robots/R9 -> 404" {
        $r = Send-Get -Url "http://localhost:$HostPort/api/robots/R9"
        if ($r.Status -ne 404) { throw "Expected HTTP 404, got $($r.Status)" }
        return "HTTP 404 NotFound verified"
    }

    Invoke-Check "Frontend HTML & Favicons (5173)" {
        $html = Send-Get -Url "http://localhost:$WebPort/"
        if ($html.Status -ne 200 -or -not $html.Body.Contains("gRPC Mission Control")) {
            throw "Dashboard HTML check failed (HTTP $($html.Status))"
        }
        $ico = Send-Get -Url "http://localhost:$WebPort/favicon.ico"
        $svg = Send-Get -Url "http://localhost:$WebPort/favicon.svg"
        if ($ico.Status -ne 200 -or $svg.Status -ne 200) {
            throw "Favicon check failed (ico=$($ico.Status), svg=$($svg.Status))"
        }
        return "index.html, favicon.ico, favicon.svg -> HTTP 200"
    }

    Invoke-Check "Vite /api proxy -> DemoHost -> DemoService" {
        $r = Send-Get -Url "http://localhost:$WebPort/api/robots/R1"
        if ($r.Status -ne 200) { throw "Expected HTTP 200 via Vite proxy, got $($r.Status)" }
        $obj = $r.Body | ConvertFrom-Json
        if ($obj.robotId -ne "R1") { throw "Unexpected proxied payload" }
        return "Proxied R1 snapshot OK (status=$($obj.status))"
    }

    Invoke-Check "Bundled Recorded Benchmark Manifest (3 datasets)" {
        $r = Send-Get -Url "http://localhost:$WebPort/recorded-benchmarks/manifest.json"
        if ($r.Status -ne 200) { throw "Expected HTTP 200, got $($r.Status)" }
        $m = $r.Body | ConvertFrom-Json
        if ($m.entries.Count -ne 3) { throw "Expected 3 bundled entries, got $($m.entries.Count)" }
        return "campaign=$($m.campaignId), entries=$($m.entries.Count)"
    }
}
finally {
    $client.Dispose()
}

$failed = @($results | Where-Object { $_.Status -eq "FAIL" })
Write-Host ("`nSummary: {0}/{1} checks passed." -f ($results.Count - $failed.Count), $results.Count) -ForegroundColor Cyan
if ($failed.Count -gt 0) { exit 1 }
exit 0
