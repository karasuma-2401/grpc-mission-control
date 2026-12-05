<#
.SYNOPSIS
    Runs a controlled, reproducible Release benchmark campaign (REST/JSON vs gRPC/Protobuf)
    across 100, 1000, and 10000 records, capturing raw JSON/CSV artifacts and a verified manifest.
#>
[CmdletBinding()]
param(
    [int[]]$Counts = @(100, 1000, 10000),
    [int]$RunsPerCount = 3,
    [string]$CampaignId = "",
    [int]$ServicePort = 7101,
    [switch]$SkipBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if ([string]::IsNullOrWhiteSpace($CampaignId)) {
    $CampaignId = "p7-release-" + (Get-Date).ToUniversalTime().ToString("yyyyMMdd-HHmmssZ")
}

$endpoint = "https://localhost:$ServicePort"
$campaignDir = Join-Path $repoRoot (Join-Path "benchmark-results" $CampaignId)
$runtimeDir = Join-Path $repoRoot ".runtime"
$logsDir = Join-Path $runtimeDir "logs"
New-Item -ItemType Directory -Force -Path $campaignDir, $logsDir | Out-Null

function Test-PortInUse {
    param([int]$Port)
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return ($null -ne $conn)
}

function Wait-Http2ServiceReady {
    param([string]$BaseUrl, [int]$TimeoutSeconds = 25, [System.Diagnostics.Process]$Process)
    $handler = [System.Net.Http.SocketsHttpHandler]::new()
    $handler.UseProxy = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(2)
    $lastError = ""
    try {
        $deadline = [DateTime]::UtcNow.AddSeconds($TimeoutSeconds)
        while ([DateTime]::UtcNow -lt $deadline) {
            if ($Process.HasExited) {
                throw "DemoService exited early with code $($Process.ExitCode)."
            }
            try {
                $req = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get, "$BaseUrl/health/live")
                $req.Version = [System.Net.HttpVersion]::Version20
                $req.VersionPolicy = [System.Net.Http.HttpVersionPolicy]::RequestVersionExact
                $resp = $client.SendAsync($req).GetAwaiter().GetResult()
                $req.Dispose()
                if ($resp.IsSuccessStatusCode) {
                    $resp.Dispose()
                    return
                }
                $lastError = "HTTP $([int]$resp.StatusCode)"
                $resp.Dispose()
            }
            catch {
                $lastError = $_.Exception.Message
                Start-Sleep -Milliseconds 200
            }
        }
        throw "Timed out waiting for DemoService HTTP/2 TLS readiness at $BaseUrl. Last error: $lastError"
    }
    finally {
        $client.Dispose()
    }
}

function Get-Percentile95 {
    param([double[]]$Sorted)
    if ($Sorted.Length -eq 0) { return $null }
    $idx = [int][Math]::Ceiling(0.95 * $Sorted.Length) - 1
    return $Sorted[$idx]
}

function Get-Median {
    param([double[]]$Sorted)
    if ($Sorted.Length -eq 0) { return $null }
    $mid = [int][Math]::Floor($Sorted.Length / 2)
    if ($Sorted.Length % 2 -eq 1) { return $Sorted[$mid] }
    return ($Sorted[$mid - 1] + $Sorted[$mid]) / 2.0
}

function Verify-ReportIntegrity {
    param([object]$Report, [int]$ExpectedCount)
    $errors = [System.Collections.Generic.List[string]]::new()
    if ($Report.recordCount -ne $ExpectedCount) { $errors.Add("recordCount mismatch") }
    $expectedSamples = 2 * $Report.rounds * $Report.requestsPerRound
    if ($Report.samples.Count -ne $expectedSamples) { $errors.Add("Expected $expectedSamples samples, got $($Report.samples.Count)") }

    $keys = [System.Collections.Generic.HashSet[string]]::new()
    foreach ($s in $Report.samples) {
        $k = "$($s.protocol):$($s.round):$($s.iteration)"
        if (-not $keys.Add($k)) { $errors.Add("Duplicate sample $k") }
    }

    foreach ($pair in @(
        @{ Name = "REST"; Block = $Report.rest },
        @{ Name = "gRPC"; Block = $Report.grpc }
    )) {
        $pSamples = @($Report.samples | Where-Object { $_.protocol -eq $pair.Name })
        $succ = @($pSamples | Where-Object { $_.success -eq $true })
        if ($pSamples.Count -ne $pair.Block.attempts) { $errors.Add("$($pair.Name) attempts mismatch") }
        if ($succ.Count -ne $pair.Block.successful) { $errors.Add("$($pair.Name) successful mismatch") }

        $lats = @($succ | ForEach-Object { [double]$_.latencyMs } | Sort-Object)
        $reP50 = Get-Median -Sorted $lats
        $reP95 = Get-Percentile95 -Sorted $lats
        if ($null -ne $reP50 -and [Math]::Abs($reP50 - [double]$pair.Block.p50Ms) -gt 0.001) {
            $errors.Add("$($pair.Name) p50 mismatch")
        }
        if ($null -ne $reP95 -and [Math]::Abs($reP95 - [double]$pair.Block.p95Ms) -gt 0.001) {
            $errors.Add("$($pair.Name) p95 mismatch")
        }
    }
    return $errors
}

Write-Host "=== gRPC Mission Control — Release Benchmark Campaign ===" -ForegroundColor Cyan
Write-Host "Campaign ID : $CampaignId"
Write-Host "Repo Root   : $repoRoot"
Write-Host "Output Dir  : $campaignDir"

if (Test-PortInUse -Port $ServicePort) {
    $owner = Get-NetTCPConnection -LocalPort $ServicePort -State Listen | Select-Object -First 1
    throw "Port $ServicePort is already in use by PID $($owner.OwningProcess). Stop active demo processes (scripts/stop-demo.ps1) before running an isolated benchmark campaign."
}

$dotnetVersion = (& dotnet --version).Trim()
$gitCommit = (& git -C $repoRoot rev-parse HEAD).Trim()
$gitBranch = (& git -C $repoRoot rev-parse --abbrev-ref HEAD).Trim()
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$os = Get-CimInstance Win32_OperatingSystem | Select-Object -First 1
$cs = Get-CimInstance Win32_ComputerSystem | Select-Object -First 1

if (-not $SkipBuild) {
    Write-Host "Building DemoService and BenchmarkCli in Release mode..."
    & dotnet build (Join-Path $repoRoot "src/MissionControl.DemoService/MissionControl.DemoService.csproj") -c Release --no-restore
    if ($LASTEXITCODE -ne 0) { throw "DemoService Release build failed (exit $LASTEXITCODE)." }
    & dotnet build (Join-Path $repoRoot "src/MissionControl.BenchmarkCli/MissionControl.BenchmarkCli.csproj") -c Release --no-restore
    if ($LASTEXITCODE -ne 0) { throw "BenchmarkCli Release build failed (exit $LASTEXITCODE)." }
}

$serviceDll = Join-Path $repoRoot "src/MissionControl.DemoService/bin/Release/net11.0/MissionControl.DemoService.dll"
$cliDll = Join-Path $repoRoot "src/MissionControl.BenchmarkCli/bin/Release/net11.0/MissionControl.BenchmarkCli.dll"
if (-not (Test-Path $serviceDll)) { throw "Missing $serviceDll. Run without -SkipBuild first." }
if (-not (Test-Path $cliDll)) { throw "Missing $cliDll. Run without -SkipBuild first." }

$serviceOutLog = Join-Path $logsDir "campaign-$CampaignId-service.out.log"
$serviceErrLog = Join-Path $logsDir "campaign-$CampaignId-service.err.log"

$serviceProc = Start-Process -FilePath "dotnet" `
    -ArgumentList @("exec", "`"$serviceDll`"", "--Server:Port=$ServicePort") `
    -WorkingDirectory (Split-Path $serviceDll -Parent) `
    -RedirectStandardOutput $serviceOutLog `
    -RedirectStandardError $serviceErrLog `
    -PassThru -NoNewWindow

$campaignStartedUtc = [DateTimeOffset]::UtcNow.ToString("o")
$attempts = [System.Collections.Generic.List[object]]::new()

try {
    Write-Host "Waiting for DemoService (PID $($serviceProc.Id)) on $endpoint (HTTP/2 + TLS)..."
    Wait-Http2ServiceReady -BaseUrl $endpoint -TimeoutSeconds 25 -Process $serviceProc
    Write-Host "DemoService is ready." -ForegroundColor Green

    foreach ($count in $Counts) {
        for ($runIndex = 1; $runIndex -le $RunsPerCount; $runIndex++) {
            Write-Host "`n--- Running count=$count | run $runIndex/$RunsPerCount ---" -ForegroundColor Yellow
            $beforeFiles = @(Get-ChildItem -Path $campaignDir -Filter "benchmark-$count-*.json" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
            $attemptStarted = [DateTimeOffset]::UtcNow
            $cliOut = Join-Path $logsDir "campaign-$CampaignId-c$count-r$runIndex.out.log"
            $cliErr = Join-Path $logsDir "campaign-$CampaignId-c$count-r$runIndex.err.log"

            $cliProc = Start-Process -FilePath "dotnet" `
                -ArgumentList @("exec", "`"$cliDll`"", "$count", "--output", "`"$campaignDir`"", "--endpoint", "`"$endpoint`"") `
                -WorkingDirectory $repoRoot `
                -RedirectStandardOutput $cliOut `
                -RedirectStandardError $cliErr `
                -PassThru -Wait -NoNewWindow

            $exitCode = $cliProc.ExitCode
            $durationSec = [Math]::Round(([DateTimeOffset]::UtcNow - $attemptStarted).TotalSeconds, 3)

            $newJson = Get-ChildItem -Path $campaignDir -Filter "benchmark-$count-*.json" -ErrorAction SilentlyContinue |
                Where-Object { $beforeFiles -notcontains $_.Name } |
                Sort-Object LastWriteTimeUtc -Descending |
                Select-Object -First 1

            $entry = [ordered]@{
                recordCount     = $count
                runIndex        = $runIndex
                startedAtUtc    = $attemptStarted.ToString("o")
                durationSeconds = $durationSec
                exitCode        = $exitCode
                runId           = $null
                valid           = $false
                integrityErrors = @()
                jsonPath        = $null
                csvPath         = $null
                datasetSha256   = $null
                rest            = $null
                grpc            = $null
                error           = $null
            }

            if ($null -ne $newJson) {
                $relJson = [System.IO.Path]::GetRelativePath($repoRoot, $newJson.FullName).Replace("\", "/")
                $csvFull = [System.IO.Path]::ChangeExtension($newJson.FullName, ".csv")
                $relCsv = if (Test-Path $csvFull) { [System.IO.Path]::GetRelativePath($repoRoot, $csvFull).Replace("\", "/") } else { $null }

                $report = Get-Content -Path $newJson.FullName -Raw | ConvertFrom-Json
                $integrityErrors = @(Verify-ReportIntegrity -Report $report -ExpectedCount $count)

                $entry.runId = $report.runId
                $entry.valid = [bool]($report.valid -and $exitCode -eq 0 -and $integrityErrors.Count -eq 0)
                $entry.integrityErrors = $integrityErrors
                $entry.jsonPath = $relJson
                $entry.csvPath = $relCsv
                $entry.datasetSha256 = $report.datasetSha256
                $entry.rest = $report.rest
                $entry.grpc = $report.grpc

                Write-Host ("RunId={0} Valid={1} | REST p50={2:F3}ms p95={3:F3}ms ({4} B) | gRPC p50={5:F3}ms p95={6:F3}ms ({7} B)" -f `
                    $report.runId, $entry.valid, $report.rest.p50Ms, $report.rest.p95Ms, $report.rest.responseBytes, `
                    $report.grpc.p50Ms, $report.grpc.p95Ms, $report.grpc.responseBytes)
            }
            else {
                $errText = if (Test-Path $cliErr) { (Get-Content $cliErr -Raw).Trim() } else { "No JSON artifact produced." }
                $entry.error = $errText
                Write-Warning "Attempt failed (exit=$exitCode): $errText"
            }

            $attempts.Add([pscustomobject]$entry)
        }
    }
}
finally {
    if ($null -ne $serviceProc -and -not $serviceProc.HasExited) {
        Write-Host "`nStopping campaign DemoService (PID $($serviceProc.Id))..."
        Stop-Process -Id $serviceProc.Id -Force -ErrorAction SilentlyContinue
        $serviceProc.WaitForExit(5000) | Out-Null
    }
    $serviceProc.Dispose()
}

# Build per-dataset run-to-run summary (median of run p50s & min-max ranges; NOT pooled sample percentiles)
$datasetSummaries = [System.Collections.Generic.List[object]]::new()
foreach ($count in $Counts) {
    $validRuns = @($attempts | Where-Object { $_.recordCount -eq $count -and $_.valid -eq $true })
    $allForCount = @($attempts | Where-Object { $_.recordCount -eq $count })

    $hashes = @($validRuns | Select-Object -ExpandProperty datasetSha256 -Unique)
    $restP50s = @($validRuns | ForEach-Object { [double]$_.rest.p50Ms } | Sort-Object)
    $grpcP50s = @($validRuns | ForEach-Object { [double]$_.grpc.p50Ms } | Sort-Object)
    $restP95s = @($validRuns | ForEach-Object { [double]$_.rest.p95Ms } | Sort-Object)
    $grpcP95s = @($validRuns | ForEach-Object { [double]$_.grpc.p95Ms } | Sort-Object)

    # Public deterministic selection rule for Recorded Fallback:
    # Choose the valid run whose gRPC p50 is closest to the dataset's median gRPC p50 (tie-break: earliest run).
    $selectedRecorded = $null
    if ($validRuns.Count -gt 0) {
        $medGrpcP50 = Get-Median -Sorted $grpcP50s
        $selectedRecorded = $validRuns |
            Sort-Object { [Math]::Abs([double]$_.grpc.p50Ms - $medGrpcP50) }, { $_.runIndex } |
            Select-Object -First 1
    }

    $datasetSummaries.Add([ordered]@{
        recordCount           = $count
        totalAttempts         = $allForCount.Count
        validRuns             = $validRuns.Count
        failedAttempts        = $allForCount.Count - $validRuns.Count
        datasetSha256Unique   = $hashes
        restResponseBytes     = if ($validRuns.Count -gt 0) { $validRuns[0].rest.responseBytes } else { $null }
        grpcResponseBytes     = if ($validRuns.Count -gt 0) { $validRuns[0].grpc.responseBytes } else { $null }
        restRunP50MedianMs    = Get-Median -Sorted $restP50s
        restRunP50MinMs       = if ($restP50s.Count -gt 0) { $restP50s[0] } else { $null }
        restRunP50MaxMs       = if ($restP50s.Count -gt 0) { $restP50s[-1] } else { $null }
        grpcRunP50MedianMs    = Get-Median -Sorted $grpcP50s
        grpcRunP50MinMs       = if ($grpcP50s.Count -gt 0) { $grpcP50s[0] } else { $null }
        grpcRunP50MaxMs       = if ($grpcP50s.Count -gt 0) { $grpcP50s[-1] } else { $null }
        restRunP95MedianMs    = Get-Median -Sorted $restP95s
        restRunP95MinMs       = if ($restP95s.Count -gt 0) { $restP95s[0] } else { $null }
        restRunP95MaxMs       = if ($restP95s.Count -gt 0) { $restP95s[-1] } else { $null }
        grpcRunP95MedianMs    = Get-Median -Sorted $grpcP95s
        grpcRunP95MinMs       = if ($grpcP95s.Count -gt 0) { $grpcP95s[0] } else { $null }
        grpcRunP95MaxMs       = if ($grpcP95s.Count -gt 0) { $grpcP95s[-1] } else { $null }
        recordedSelectionRule = "Valid run with gRPC p50 closest to the dataset median-of-run-p50 (tie-break: earliest runIndex)."
        selectedRecordedRunId = if ($null -ne $selectedRecorded) { $selectedRecorded.runId } else { $null }
        selectedRecordedJson  = if ($null -ne $selectedRecorded) { $selectedRecorded.jsonPath } else { $null }
    })
}

$manifest = [ordered]@{
    campaignId          = $CampaignId
    startedAtUtc        = $campaignStartedUtc
    completedAtUtc      = [DateTimeOffset]::UtcNow.ToString("o")
    gitBranch           = $gitBranch
    gitCommit           = $gitCommit
    buildConfiguration  = [ordered]@{
        client = "Release"
        server = "Release"
    }
    methodology         = [ordered]@{
        datasetVersion      = "robot-batch-v1"
        transport           = "HTTP/2 over TLS"
        compression         = "No payload compression configured"
        concurrency         = 1
        rounds              = 4
        requestsPerRound    = 25
        warmupsPerBlock     = 5
        alternatingOrder    = "AB-BA-AB-BA"
        clientChannelReuse  = $true
        isolationNotes      = "Single localhost DemoService in Release without debugger; R1 Idle; no concurrent UI/streams/CLI."
    }
    environment         = [ordered]@{
        machineModel            = "$($cs.Manufacturer) $($cs.Model)".Trim()
        cpu                     = $cpu.Name.Trim()
        physicalCores           = $cpu.NumberOfCores
        logicalProcessors       = $cpu.NumberOfLogicalProcessors
        totalRamGiB             = [Math]::Round($cs.TotalPhysicalMemory / 1GB, 2)
        os                      = "$($os.Caption) (Build $($os.BuildNumber))"
        dotnetSdk               = $dotnetVersion
        endpoint                = $endpoint
    }
    commandTemplate     = "dotnet exec src/MissionControl.BenchmarkCli/bin/Release/net11.0/MissionControl.BenchmarkCli.dll <count> --output benchmark-results/$CampaignId --endpoint $endpoint"
    datasetSummaries    = $datasetSummaries
    attempts            = $attempts
}

$docsBenchDir = Join-Path $repoRoot "docs/benchmark"
New-Item -ItemType Directory -Force -Path $docsBenchDir | Out-Null

$manifestJson = $manifest | ConvertTo-Json -Depth 10
$campaignManifestPath = Join-Path $campaignDir "campaign-manifest.json"
$docsManifestPath = Join-Path $docsBenchDir "campaign-manifest.json"

[System.IO.File]::WriteAllText($campaignManifestPath, $manifestJson, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText($docsManifestPath, $manifestJson, [System.Text.UTF8Encoding]::new($false))

$totalValid = @($attempts | Where-Object { $_.valid -eq $true }).Count
$expectedValid = $Counts.Count * $RunsPerCount
Write-Host "`n=== Campaign Complete: $totalValid / $expectedValid valid runs ===" -ForegroundColor Cyan
Write-Host "Manifest saved to:"
Write-Host "  - $campaignManifestPath"
Write-Host "  - $docsManifestPath"

if ($totalValid -lt $expectedValid) {
    exit 2
}
exit 0
