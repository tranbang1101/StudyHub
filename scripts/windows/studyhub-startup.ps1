$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pm2 = Join-Path $projectRoot 'node_modules\.bin\pm2.cmd'
$logPath = Join-Path $projectRoot 'logs\startup.log'
$env:PM2_HOME = Join-Path $projectRoot 'data\pm2'

New-Item -ItemType Directory -Force -Path (Split-Path $logPath) | Out-Null
if (-not (Test-Path -LiteralPath $pm2)) {
  "$(Get-Date -Format o) PM2 is missing. Run npm.cmd install in the StudyHub folder." | Add-Content -LiteralPath $logPath
  exit 1
}

Push-Location $projectRoot
try {
  & $pm2 resurrect *>> $logPath
  if ($LASTEXITCODE -ne 0) { throw "pm2 resurrect exited with code $LASTEXITCODE" }
  "$(Get-Date -Format o) PM2 resurrect completed." | Add-Content -LiteralPath $logPath
} catch {
  "$(Get-Date -Format o) Startup failed: $($_.Exception.Message)" | Add-Content -LiteralPath $logPath
  exit 1
} finally {
  Pop-Location
}
