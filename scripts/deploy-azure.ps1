#Requires -Version 7.0
<#
.SYNOPSIS
    Deploy two public GHCR images to Azure Container Apps Consumption.
    Requires Azure CLI, az login, and permission to create resources in the subscription.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [string]$SubscriptionId,

    [Parameter(Mandatory)]
    [string]$ResourceGroup,

    [Parameter(Mandatory)]
    [ValidatePattern('^ghcr\.io/[a-z0-9][a-z0-9._/-]*(:[A-Za-z0-9_][A-Za-z0-9_.-]*|@sha256:[a-f0-9]{64})$')]
    [string]$ServiceImage,

    [Parameter(Mandatory)]
    [ValidatePattern('^ghcr\.io/[a-z0-9][a-z0-9._/-]*(:[A-Za-z0-9_][A-Za-z0-9_.-]*|@sha256:[a-f0-9]{64})$')]
    [string]$HostImage,

    [string]$Location = 'japanwest',

    [ValidateLength(2, 16)]
    [ValidatePattern('^[a-z][a-z0-9-]*[a-z0-9]$')]
    [string]$NamePrefix = 'grpc-demo',

    [ValidateSet(0, 1)]
    [int]$MinReplicas = 0
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$template = Join-Path $repoRoot 'infra/azure/main.bicep'

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    throw 'Chưa có Azure CLI. Cài Azure CLI, mở lại terminal và chạy az login trước.'
}

function Invoke-Azure {
    param([string[]]$Arguments)
    $result = & az @Arguments --only-show-errors --output json
    if ($LASTEXITCODE -ne 0) {
        throw "Azure CLI thất bại: az $($Arguments[0]) $($Arguments[1])."
    }
    return $result
}

function Assert-PublicGhcrImage {
    param([string]$Image)
    $null = $Image -match '^ghcr\.io/(?<repository>.+?)(?::(?<tag>[^:]+)|@(?<digest>sha256:.+))$'
    $repository = $Matches.repository
    $reference = if ($Matches.ContainsKey('digest')) { $Matches.digest } else { $Matches.tag }
    $scope = [Uri]::EscapeDataString("repository:${repository}:pull")
    try {
        # Anonymous token: do not use local Docker credentials or print the token.
        $token = Invoke-RestMethod -Uri "https://ghcr.io/token?service=ghcr.io&scope=$scope" -TimeoutSec 30
        $null = Invoke-WebRequest -Method Head -TimeoutSec 30 `
            -Uri "https://ghcr.io/v2/$repository/manifests/$reference" `
            -Headers @{
                Authorization = "Bearer $($token.token)"
                Accept = 'application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json'
            }
    }
    catch {
        throw "Không pull ẩn danh được $Image. Kiểm tra tag/digest, kết nối mạng và đặt GHCR package thành Public trước khi deploy. Chi tiết: $($_.Exception.Message)"
    }
}

Write-Host 'Kiểm tra đăng nhập, template và quyền truy cập public của image...'
$null = Invoke-Azure -Arguments @('account', 'show', '--subscription', $SubscriptionId)
$null = Invoke-Azure -Arguments @('bicep', 'build', '--file', $template, '--stdout')
Assert-PublicGhcrImage -Image $ServiceImage
Assert-PublicGhcrImage -Image $HostImage

Write-Host "Triển khai vào subscription $SubscriptionId / resource group $ResourceGroup / $Location"
$null = Invoke-Azure -Arguments @('provider', 'register', '--namespace', 'Microsoft.App', '--wait', '--subscription', $SubscriptionId)
$null = Invoke-Azure -Arguments @('provider', 'register', '--namespace', 'Microsoft.OperationalInsights', '--wait', '--subscription', $SubscriptionId)
$groupExists = Invoke-Azure -Arguments @('group', 'exists', '--name', $ResourceGroup, '--subscription', $SubscriptionId) | ConvertFrom-Json
if (-not $groupExists) {
    $null = Invoke-Azure -Arguments @('group', 'create', '--name', $ResourceGroup, '--location', $Location, '--subscription', $SubscriptionId)
}

$deployment = Invoke-Azure -Arguments @(
    'deployment', 'group', 'create',
    '--name', 'mission-control',
    '--subscription', $SubscriptionId,
    '--resource-group', $ResourceGroup,
    '--template-file', $template,
    '--parameters',
    "serviceImage=$ServiceImage", "hostImage=$HostImage",
    "location=$Location", "namePrefix=$NamePrefix", "minReplicas=$MinReplicas"
) | ConvertFrom-Json

$dashboardUrl = $deployment.properties.outputs.dashboardUrl.value
Write-Host "Dashboard: $dashboardUrl"
Write-Host "Kiểm tra: pwsh -File scripts/smoke-test-azure.ps1 -BaseUrl $dashboardUrl"
