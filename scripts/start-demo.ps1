<#
.SYNOPSIS
    Starts gRPC Mission Control locally (DemoService + DemoHost + React/Vite dashboard)
    with safe preflight checks, HTTP/2 + TLS readiness polling, PID tracking, and rollback on failure.
#>
[CmdletBinding()]
param(
    [switch]$Setup,
    [switch]$Rebuild,
    [switch]$NoBuild,
    [int]$TimeoutSeconds = 30
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$webDir = Join-Path $repoRoot "web/mission-control-dashboard"
$runtimeDir = Join-Path $repoRoot ".runtime"
$logsDir = Join-Path $runtimeDir "logs"
$pidFile = Join-Path $runtimeDir "demo-pids.json"
New-Item -ItemType Directory -Force -Path $logsDir | Out-Null

$servicePort = 7101
$hostPort = 5100
$webPort = 5173

function Get-PortOwner {
    param([int]$Port)
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $conn) { return $null }
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($conn.OwningProcess)" -ErrorAction SilentlyContinue
    return [pscustomobject]@{
        Port        = $Port
        Pid         = $conn.OwningProcess
        Name        = if ($proc) { $proc.Name } else { "unknown" }
        CommandLine = if ($proc) { $proc.CommandLine } else { "" }
    }
}

function Stop-OwnedProcessTree {
    param([int]$ProcessId)
    try {
        $children = Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue
        foreach ($child in $children) {
            Stop-OwnedProcessTree -ProcessId $child.ProcessId
        }
        Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    }
    catch {
        # Already exited
    }
}

function Wait-HttpReady {
    param(
        [string]$Url,
        [bool]$ExactHttp2,
        [int]$TimeoutSec,
        [System.Diagnostics.Process]$Process,
        [string]$Name
    )
    $handler = [System.Net.Http.SocketsHttpHandler]::new()
    $handler.UseProxy = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(3)
    $lastErr = ""
    try {
        $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSec)
        while ([DateTime]::UtcNow -lt $deadline) {
            if ($Process.HasExited) {
                throw "$Name exited early with code $($Process.ExitCode)."
            }
            try {
                $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get, $Url)
                if ($ExactHttp2) {
                    $req.Version = [System.Net.HttpVersion]::Version20
                    $req.VersionPolicy = [System.Net.Http.HttpVersionPolicy]::RequestVersionExact
                }
                $resp = $client.SendAsync($req).GetAwaiter().GetResult()
                $req.Dispose()
                if ($resp.IsSuccessStatusCode) {
                    $resp.Dispose()
                    return
                }
                $lastErr = "HTTP $([int]$resp.StatusCode)"
                $resp.Dispose()
            }
            catch {
                $lastErr = $_.Exception.Message
                Start-Sleep -Milliseconds 250
            }
        }
        throw "Timed out waiting for $Name at $Url ($TimeoutSec s). Last error: $lastErr"
    }
    finally {
        $client.Dispose()
    }
}

Write-Host "=== gRPC Mission Control — Preflight & Startup ===" -ForegroundColor Cyan
Write-Host "Repo Root: $repoRoot"

# 1. Toolchain verification
$globalJson = Get-Content (Join-Path $repoRoot "global.json") -Raw | ConvertFrom-Json
$dotnetVer = (& dotnet --version).Trim()
$nodeVer = (& node --version).Trim()
$npmVer = (& npm.cmd --version).Trim()
Write-Host "Toolchain: .NET SDK $dotnetVer (global.json: $($globalJson.sdk.version)) | Node $nodeVer | npm $npmVer"

if (-not (Test-Path (Join-Path $webDir "package-lock.json"))) {
    throw "Missing web/mission-control-dashboard/package-lock.json."
}

# 2. Check HTTPS dev certificate (do not silently trust without user consent)
& dotnet dev-certs https --check --trust *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Warning "ASP.NET Core HTTPS development certificate is not trusted or missing."
    Write-Host "Run the following command manually and confirm the OS prompt:" -ForegroundColor Yellow
    Write-Host "  dotnet dev-certs https --trust" -ForegroundColor Yellow
    exit 1
}

# 3. Check ports are free before starting
foreach ($port in @($servicePort, $hostPort, $webPort)) {
    $owner = Get-PortOwner -Port $port
    if ($null -ne $owner) {
        Write-Error ("Port {0} is already in use by PID {1} ({2}).`nCommand: {3}`nIf this is a previous demo run, run: pwsh -File scripts/stop-demo.ps1" -f `
            $owner.Port, $owner.Pid, $owner.Name, $owner.CommandLine)
        exit 1
    }
}

# 4. Optional setup / build
$serviceDll = Join-Path $repoRoot "src/MissionControl.DemoService/bin/Release/net11.0/MissionControl.DemoService.dll"
$hostDll = Join-Path $repoRoot "src/MissionControl.DemoHost/bin/Release/net11.0/MissionControl.DemoHost.dll"
$nodeModules = Join-Path $webDir "node_modules"

if ($Setup) {
    Write-Host "`n[Setup] Running dotnet restore, Release build, and npm ci..." -ForegroundColor Yellow
    & dotnet restore (Join-Path $repoRoot "MissionControl.sln")
    if ($LASTEXITCODE -ne 0) { throw "dotnet restore failed." }
    & dotnet build (Join-Path $repoRoot "MissionControl.sln") -c Release --no-restore
    if ($LASTEXITCODE -ne 0) { throw "dotnet build -c Release failed." }
    Push-Location $webDir
    try {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed." }
    }
    finally { Pop-Location }
}
elseif ($Rebuild -or (-not $NoBuild -and (-not (Test-Path $serviceDll) -or -not (Test-Path $hostDll)))) {
    Write-Host "`n[Build] Building .NET solution in Release mode..." -ForegroundColor Yellow
    & dotnet build (Join-Path $repoRoot "MissionControl.sln") -c Release --no-restore
    if ($LASTEXITCODE -ne 0) { throw "dotnet build -c Release failed." }
}

if (-not (Test-Path $serviceDll) -or -not (Test-Path $hostDll)) {
    throw "Release binaries missing. Run with -Setup or -Rebuild first (offline demo requires prior build)."
}
if (-not (Test-Path $nodeModules)) {
    throw "Frontend dependencies missing ($nodeModules). Run with -Setup or 'npm.cmd ci' first."
}

# 5. Launch services in dependency order with rollback on failure
$started = [System.Collections.Generic.List[object]]::new()

try {
    # 5a. DemoService (HTTP/2 + TLS on 7101)
    $svcOut = Join-Path $logsDir "demo-service.out.log"
    $svcErr = Join-Path $logsDir "demo-service.err.log"
    Write-Host "`n[1/3] Starting MissionControl.DemoService (https://localhost:$servicePort, HTTP/2 + TLS)..."
    $svcProc = Start-Process -FilePath "dotnet" `
        -ArgumentList @("exec", "`"$serviceDll`"") `
        -WorkingDirectory (Split-Path $serviceDll -Parent) `
        -RedirectStandardOutput $svcOut `
        -RedirectStandardError $svcErr `
        -PassThru -NoNewWindow

    $started.Add([ordered]@{
        role           = "DemoService"
        pid            = $svcProc.Id
        processName    = $svcProc.ProcessName
        startTimeUtc    = $svcProc.StartTime.ToUniversalTime().ToString("o")
        startTimeUnixMs = [DateTimeOffset]::new($svcProc.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()
        port           = $servicePort
        marker         = "MissionControl.DemoService"
        stdoutLog      = $svcOut
        stderrLog      = $svcErr
    })
    Wait-HttpReady -Url "https://localhost:$servicePort/health/live" -ExactHttp2 $true -TimeoutSec $TimeoutSeconds -Process $svcProc -Name "DemoService"
    Write-Host "      DemoService ready (PID $($svcProc.Id))." -ForegroundColor Green

    # 5b. DemoHost (HTTP on 5100 -> native gRPC to 7101)
    $hostOut = Join-Path $logsDir "demo-host.out.log"
    $hostErr = Join-Path $logsDir "demo-host.err.log"
    Write-Host "[2/3] Starting MissionControl.DemoHost (http://localhost:$hostPort)..."
    $hostProc = Start-Process -FilePath "dotnet" `
        -ArgumentList @("exec", "`"$hostDll`"") `
        -WorkingDirectory (Split-Path $hostDll -Parent) `
        -RedirectStandardOutput $hostOut `
        -RedirectStandardError $hostErr `
        -PassThru -NoNewWindow

    $started.Add([ordered]@{
        role           = "DemoHost"
        pid            = $hostProc.Id
        processName    = $hostProc.ProcessName
        startTimeUtc    = $hostProc.StartTime.ToUniversalTime().ToString("o")
        startTimeUnixMs = [DateTimeOffset]::new($hostProc.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()
        port           = $hostPort
        marker         = "MissionControl.DemoHost"
        stdoutLog      = $hostOut
        stderrLog      = $hostErr
    })
    Wait-HttpReady -Url "http://localhost:$hostPort/health/ready" -ExactHttp2 $false -TimeoutSec $TimeoutSeconds -Process $hostProc -Name "DemoHost"
    Write-Host "      DemoHost ready (PID $($hostProc.Id), gRPC dependency verified)." -ForegroundColor Green

    # 5c. Vite React Dashboard (HTTP on 5173, proxies /api and /hubs to 5100)
    $webOut = Join-Path $logsDir "demo-web.out.log"
    $webErr = Join-Path $logsDir "demo-web.err.log"
    $viteEntry = Join-Path $webDir "node_modules/vite/bin/vite.js"
    if (-not (Test-Path $viteEntry)) {
        throw "Vite entrypoint not found at $viteEntry. Run 'npm.cmd ci' first."
    }
    Write-Host "[3/3] Starting React/Vite dashboard (http://localhost:$webPort)..."
    $webProc = Start-Process -FilePath "node" `
        -ArgumentList @("`"$viteEntry`"") `
        -WorkingDirectory $webDir `
        -RedirectStandardOutput $webOut `
        -RedirectStandardError $webErr `
        -PassThru -NoNewWindow

    $started.Add([ordered]@{
        role           = "Dashboard"
        pid            = $webProc.Id
        processName    = $webProc.ProcessName
        startTimeUtc    = $webProc.StartTime.ToUniversalTime().ToString("o")
        startTimeUnixMs = [DateTimeOffset]::new($webProc.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()
        port           = $webPort
        marker         = "vite"
        stdoutLog      = $webOut
        stderrLog      = $webErr
    })
    Wait-HttpReady -Url "http://localhost:$webPort/" -ExactHttp2 $false -TimeoutSec $TimeoutSeconds -Process $webProc -Name "Dashboard"
    Write-Host "      Dashboard ready (PID $($webProc.Id))." -ForegroundColor Green

    # Persist PID manifest for safe targeted shutdown
    $state = [ordered]@{
        startedAtUtc = [DateTimeOffset]::UtcNow.ToString("o")
        repoRoot     = $repoRoot
        processes    = $started
    }
    [System.IO.File]::WriteAllText($pidFile, ($state | ConvertTo-Json -Depth 6), [System.Text.UTF8Encoding]::new($false))

    Write-Host "`n=== All services READY ===" -ForegroundColor Green
    Write-Host "  Dashboard   : http://localhost:$webPort"
    Write-Host "  DemoHost    : http://localhost:$hostPort (/health/ready)"
    Write-Host "  DemoService : https://localhost:$servicePort (HTTP/2 + TLS)"
    Write-Host "  Logs        : $logsDir"
    Write-Host "  Stop command: pwsh -File scripts/stop-demo.ps1"
    exit 0
}
catch {
    Write-Error "Startup failed: $($_.Exception.Message)"
    Write-Host "Rolling back partial processes started in this run..." -ForegroundColor Yellow
    for ($i = $started.Count - 1; $i -ge 0; $i--) {
        $item = $started[$i]
        Write-Host "  Stopping $($item.role) (PID $($item.pid))..."
        Stop-OwnedProcessTree -ProcessId ([int]$item.pid)
    }
    if (Test-Path $pidFile) { Remove-Item $pidFile -Force -ErrorAction SilentlyContinue }
    Write-Host "Check logs in: $logsDir" -ForegroundColor Yellow
    exit 1
}
