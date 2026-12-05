<#
.SYNOPSIS
    Safely stops only the demo processes launched by scripts/start-demo.ps1
    in reverse dependency order (Dashboard -> DemoHost -> DemoService),
    verifying process identity and start time to protect against PID reuse.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$pidFile = Join-Path $repoRoot ".runtime/demo-pids.json"

function Stop-Tree {
    param([int]$ProcessId)
    $children = Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue
    foreach ($child in $children) {
        Stop-Tree -ProcessId $child.ProcessId
    }
    Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
}

if (-not (Test-Path $pidFile)) {
    Write-Host "No active PID manifest found at $pidFile. Nothing to stop." -ForegroundColor Yellow
    exit 0
}

$state = Get-Content $pidFile -Raw | ConvertFrom-Json
$procs = @($state.processes)

# Stop in reverse order: Dashboard -> DemoHost -> DemoService
[Array]::Reverse($procs)

$stoppedCount = 0
$skippedCount = 0

foreach ($entry in $procs) {
    $targetPid = [int]$entry.pid
    $live = Get-Process -Id $targetPid -ErrorAction SilentlyContinue
    if ($null -eq $live) {
        Write-Host "[$($entry.role)] PID $targetPid already exited."
        continue
    }

    # Verify identity + start time (within 2.5s) to guard against OS PID reuse
    $cim = Get-CimInstance Win32_Process -Filter "ProcessId=$targetPid" -ErrorAction SilentlyContinue
    $actualUnixMs = [DateTimeOffset]::new($live.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()
    $expectedUnixMs = [int64]$entry.startTimeUnixMs
    $startDelta = [Math]::Abs($actualUnixMs - $expectedUnixMs) / 1000.0

    $cmdLine = if ($cim) { [string]$cim.CommandLine } else { "" }
    $matchesIdentity = ($live.ProcessName -eq $entry.processName) -and ($startDelta -le 2.5) -and (
        $cmdLine.Contains($entry.marker) -or $cmdLine.Contains($repoRoot)
    )

    if (-not $matchesIdentity) {
        Write-Warning "[$($entry.role)] Skipping PID ${targetPid}: running process '$($live.ProcessName)' does not match recorded demo process identity (possible PID reuse)."
        $skippedCount++
        continue
    }

    Write-Host "[$($entry.role)] Stopping PID $targetPid ($($live.ProcessName))..."
    Stop-Tree -ProcessId $targetPid

    $deadline = [DateTime]::UtcNow.AddSeconds(5)
    while ([DateTime]::UtcNow -lt $deadline) {
        if ($null -eq (Get-Process -Id $targetPid -ErrorAction SilentlyContinue)) { break }
        Start-Sleep -Milliseconds 100
    }

    if ($null -eq (Get-Process -Id $targetPid -ErrorAction SilentlyContinue)) {
        Write-Host "[$($entry.role)] Stopped cleanly." -ForegroundColor Green
        $stoppedCount++
    }
    else {
        Write-Warning "[$($entry.role)] PID $targetPid did not exit within 5 seconds."
        $skippedCount++
    }
}

Remove-Item -Path $pidFile -Force -ErrorAction SilentlyContinue

# Confirm demo ports are released
$stillListening = @()
foreach ($port in @(5173, 5100, 7101)) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -ne $c) {
        $stillListening += "$port (PID $($c.OwningProcess))"
    }
}

Write-Host "`nStopped $stoppedCount demo process(es). Skipped: $skippedCount." -ForegroundColor Cyan
if ($stillListening.Count -gt 0) {
    Write-Warning ("The following ports are still occupied by other processes: " + ($stillListening -join ", "))
    exit 2
}

Write-Host "All demo ports (7101, 5100, 5173) are clear." -ForegroundColor Green
exit 0
