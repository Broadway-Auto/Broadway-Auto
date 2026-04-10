# Run at logon via Task Scheduler, e.g.:
#   powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\repos\Broadway-Auto\scripts\startup-docker.ps1"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $RepoRoot

$timeoutSec = if ($env:DOCKER_DEFAULT_TIMEOUT) { [int]$env:DOCKER_DEFAULT_TIMEOUT } else { 120 }
$elapsed = 0
$oldEap = $ErrorActionPreference
$ErrorActionPreference = 'SilentlyContinue'
while ($true) {
    & docker info 1>$null 2>$null
    if ($LASTEXITCODE -eq 0) { break }
    if ($elapsed -ge $timeoutSec) {
        $ErrorActionPreference = $oldEap
        Write-Error "Docker did not become ready within ${timeoutSec}s."
        exit 1
    }
    Start-Sleep -Seconds 2
    $elapsed += 2
}
$ErrorActionPreference = 'Stop'

$envFile = Join-Path $RepoRoot 'docker.env'
if (-not (Test-Path -LiteralPath $envFile)) {
    Write-Error "Missing docker.env at $envFile - copy from docker.env.example and configure."
    exit 1
}

& docker compose up -d --build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
