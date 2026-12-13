param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('start', 'stop', 'restart', 'status', 'logs', 'monitor')]
  [string]$Action
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pm2 = Join-Path $projectRoot 'node_modules\.bin\pm2.cmd'
$pm2State = Join-Path $PSScriptRoot 'pm2-state.cjs'
$ecosystem = Join-Path $projectRoot 'ecosystem.config.cjs'
$httpsService = Get-Service -Name 'StudyHubCaddy' -ErrorAction SilentlyContinue
$env:PM2_HOME = Join-Path $projectRoot 'data\pm2'
New-Item -ItemType Directory -Force -Path (Join-Path $projectRoot 'logs') | Out-Null

function Get-StudyHubProcesses {
  $json = & node $pm2State
  if ($LASTEXITCODE -ne 0) { return @() }
  try { return @($json | ConvertFrom-Json) } catch { return @() }
}

if (-not (Test-Path -LiteralPath $pm2)) {
  throw 'PM2 is not installed. Run npm.cmd install in the StudyHub folder.'
}
Push-Location $projectRoot
try {
  switch ($Action) {
    'start' {
      $processes = @(Get-StudyHubProcesses)
      $studyHub = $processes | Where-Object { $_.name -eq 'studyhub' } | Select-Object -First 1
      $running = $studyHub -and $studyHub.status -eq 'online' -and [int]$studyHub.pid -gt 0
      if ($running) {
        Write-Output 'StudyHub is already running; no duplicate instance was started.'
      } else {
        if (-not $httpsService) { throw 'StudyHub HTTPS is not installed. Run setup-studyhub-https.bat as administrator before starting or restarting the updated PM2 configuration.' }
        $known = $null -ne $studyHub
        if ($known) { & $pm2 restart studyhub --update-env }
        else { & $pm2 start $ecosystem --only studyhub --update-env }
        if ($LASTEXITCODE -ne 0) { throw "PM2 start failed with exit code $LASTEXITCODE" }
        & $pm2 save
      }
      Start-Sleep -Seconds 2
      $healthUrl = if ($httpsService) { 'https://studyhub.local/health' } else { 'http://studyhub.local/health' }
      Invoke-RestMethod -Uri $healthUrl -TimeoutSec 5 | ConvertTo-Json -Compress
    }
    'stop' {
      & $pm2 delete studyhub 2>$null
      & $pm2 save --force
      Write-Output 'StudyHub stopped and removed from the PM2 saved process list.'
    }
    'restart' {
      if (-not $httpsService) { throw 'StudyHub HTTPS is not installed. Run setup-studyhub-https.bat as administrator before restarting the updated PM2 configuration.' }
      $known = @(Get-StudyHubProcesses | Where-Object { $_.name -eq 'studyhub' }).Count -gt 0
      if ($known) { & $pm2 restart studyhub --update-env }
      else { & $pm2 start $ecosystem --only studyhub --update-env }
      if ($LASTEXITCODE -ne 0) { throw "PM2 restart failed with exit code $LASTEXITCODE" }
      & $pm2 save
      Start-Sleep -Seconds 2
      Invoke-RestMethod -Uri 'https://studyhub.local/health' -TimeoutSec 5 | ConvertTo-Json -Compress
    }
    'status' {
      & $pm2 status studyhub
      try {
        $protocol = if ($httpsService) { 'https' } else { 'http' }
        $localHealth = Invoke-RestMethod -Uri "${protocol}://studyhub.local/health" -TimeoutSec 3
        Write-Output "Website host $($protocol.ToUpperInvariant()) health: OK ($($localHealth.status))"
      } catch {
        Write-Warning "Website host HTTP health check failed: $($_.Exception.Message)"
      }
      try {
        $protocol = if ($httpsService) { 'https' } else { 'http' }
        $portalHealth = Invoke-RestMethod -Uri "${protocol}://studyhub.app.local/health" -TimeoutSec 3
        Write-Output "Portal host $($protocol.ToUpperInvariant()) health: OK ($($portalHealth.status)) at ${protocol}://studyhub.app.local"
      } catch {
        Write-Warning "Portal host HTTP health check failed: $($_.Exception.Message)"
      }
    }
    'logs' {
      Write-Output '--- StudyHub standard output (last 80 lines) ---'
      Get-Content -LiteralPath (Join-Path $projectRoot 'logs\studyhub-out.log') -Tail 80 -ErrorAction SilentlyContinue
      Write-Output '--- StudyHub errors (last 80 lines) ---'
      Get-Content -LiteralPath (Join-Path $projectRoot 'logs\studyhub-error.log') -Tail 80 -ErrorAction SilentlyContinue
      Write-Output '--- Windows startup task ---'
      Get-Content -LiteralPath (Join-Path $projectRoot 'logs\startup.log') -Tail 30 -ErrorAction SilentlyContinue
    }
    'monitor' { & $pm2 monit }
  }
} finally {
  Pop-Location
}
