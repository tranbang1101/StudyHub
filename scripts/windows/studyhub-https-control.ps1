param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('start', 'stop', 'restart', 'status', 'logs')]
  [string]$Action
)
$ErrorActionPreference = 'Stop'
$serviceName = 'StudyHubCaddy'
$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if (-not $service -and $Action -ne 'logs') { throw 'StudyHubCaddy service is not installed. Run setup-studyhub-https.bat as administrator.' }

switch ($Action) {
  'start' { Start-Service -Name $serviceName; Get-Service -Name $serviceName | Select-Object Name, Status, StartType }
  'stop' { Stop-Service -Name $serviceName; Get-Service -Name $serviceName | Select-Object Name, Status, StartType }
  'restart' { Restart-Service -Name $serviceName; Get-Service -Name $serviceName | Select-Object Name, Status, StartType }
  'status' {
    Get-Service -Name $serviceName | Select-Object Name, Status, StartType
    foreach ($url in @('https://studyhub.local/health', 'https://studyhub.app.local/health')) {
      try { $health = Invoke-RestMethod -Uri $url -TimeoutSec 5; Write-Output "$url : $($health.status)" }
      catch { Write-Warning "$url : $($_.Exception.Message)" }
    }
    $appListener = Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($appListener) { Write-Output "Express listens on $($appListener.LocalAddress):3000 (PID $($appListener.OwningProcess))." }
    else { Write-Warning 'No process is listening on Express port 3000.' }
  }
  'logs' {
    $log = Join-Path $env:ProgramData 'StudyHub\logs\access.log'
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log -Tail 80 }
    else { Write-Output 'No Caddy access log yet. Startup failures are recorded in Windows Event Viewer → Windows Logs → Application/System.' }
  }
}
