$ErrorActionPreference = 'Stop'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Run setup-studyhub-local.bat with Run as administrator once to add the local hosts entry and register the logon task.'
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$pm2 = Join-Path $projectRoot 'node_modules\.bin\pm2.cmd'
if (-not (Test-Path -LiteralPath $pm2)) { throw 'PM2 dependency is missing. Run npm.cmd install in the StudyHub folder first.' }

$pm2Processes = @()
try { $pm2Processes = @((& node (Join-Path $PSScriptRoot 'pm2-state.cjs') | ConvertFrom-Json)) } catch { $pm2Processes = @() }
$existingStudyHub = @($pm2Processes | Where-Object { $_.name -eq 'studyhub' -and $_.status -eq 'online' -and [int]$_.pid -gt 0 }).Count -gt 0
$httpsService = Get-Service -Name 'StudyHubCaddy' -ErrorAction SilentlyContinue
$port80Available = $true
$portProbe = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 80)
try { $portProbe.Start() } catch { $port80Available = $false } finally { $portProbe.Stop() }
if (-not $port80Available -and -not $existingStudyHub -and -not $httpsService) {
  throw 'TCP port 80 is already occupied by another application. Stop it before installing StudyHub.'
}

$hostsPath = Join-Path $env:SystemRoot 'System32\drivers\etc\hosts'
$hostLines = @(Get-Content -LiteralPath $hostsPath)
$others = @($hostLines | Where-Object { $_ -notmatch '(?i)\bstudyhub\.local\b|\bstudyhub\.app\.local\b' })
$others += '127.0.0.1 studyhub.local studyhub.app.local'
$newHosts = ($others -join "`r`n") + "`r`n"
[System.IO.File]::WriteAllText($hostsPath, $newHosts, [System.Text.UTF8Encoding]::new($false))
Clear-DnsClientCache

$user = $identity.Name
$startupScript = Join-Path $projectRoot 'scripts\windows\studyhub-startup.ps1'
$powershell = Join-Path $PSHOME 'powershell.exe'
$action = New-ScheduledTaskAction -Execute $powershell -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$startupScript`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $user
$taskPrincipal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Seconds 60) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'StudyHub Persistent Local Server' -Action $action -Trigger $trigger -Principal $taskPrincipal -Settings $settings -Description 'Restores the single local StudyHub PM2 process when the current Windows user signs in.' -Force | Out-Null

$controlScript = Join-Path $PSScriptRoot 'studyhub-control.ps1'
& $controlScript -Action start

Write-Output 'Installed. Hosts mapping: studyhub.local and studyhub.app.local -> 127.0.0.1'
Write-Output "Startup task: StudyHub Persistent Local Server (runs when $user signs in; Windows password is not stored)."
if ($httpsService) {
  Write-Output 'Express binds only to 127.0.0.1:3000; the local Caddy service handles loopback ports 80/443. No public firewall rule was added.'
} else {
  Write-Output 'The legacy app binds only to 127.0.0.1:80; no public firewall rule or reverse proxy was added.'
}
