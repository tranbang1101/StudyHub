$ErrorActionPreference = 'Stop'

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Run setup-studyhub-https.bat with Run as administrator. It installs a trusted local CA, edits Windows Hosts, and registers a Windows service.'
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$programRoot = Join-Path $env:ProgramData 'StudyHub'
$binRoot = Join-Path $programRoot 'bin'
$certRoot = Join-Path $programRoot 'certs'
$logRoot = Join-Path $programRoot 'logs'
$caddyExe = Join-Path $binRoot 'caddy.exe'
$mkcertExe = Join-Path $binRoot 'mkcert.exe'
$certFile = Join-Path $certRoot 'studyhub-local.pem'
$keyFile = Join-Path $certRoot 'studyhub-local-key.pem'
$caddyfile = Join-Path $programRoot 'Caddyfile'
$serviceName = 'StudyHubCaddy'

New-Item -ItemType Directory -Force -Path $binRoot, $certRoot, $logRoot | Out-Null

$listener = Get-NetTCPConnection -State Listen -LocalPort 443 -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) { throw "Port 443 is already in use (PID $($listener.OwningProcess)). Stop that service before installing StudyHub HTTPS." }

$pm2 = Join-Path $projectRoot 'node_modules\.bin\pm2.cmd'
$pm2State = Join-Path $projectRoot 'scripts\windows\pm2-state.cjs'
$env:PM2_HOME = Join-Path $projectRoot 'data\pm2'
$studyHubPid = 0
try {
  $processes = @((& node $pm2State | ConvertFrom-Json))
  $studyHub = $processes | Where-Object { $_.name -eq 'studyhub' -and $_.status -eq 'online' } | Select-Object -First 1
  if ($studyHub) { $studyHubPid = [int]$studyHub.pid }
} catch { }
$httpListeners = @(Get-NetTCPConnection -State Listen -LocalPort 80 -ErrorAction SilentlyContinue)
foreach ($httpListener in $httpListeners) {
  if ($studyHubPid -le 0 -or [int]$httpListener.OwningProcess -ne $studyHubPid) {
    throw "Port 80 is already in use by PID $($httpListener.OwningProcess), not the StudyHub PM2 process. Stop that service before setup; no other project will be changed."
  }
}

Write-Output 'Downloading mkcert from its official distribution endpoint...'
Invoke-WebRequest -Uri 'https://dl.filippo.io/mkcert/latest?for=windows/amd64' -OutFile $mkcertExe
Write-Output 'Downloading Caddy from the official Caddy download service...'
Invoke-WebRequest -Uri 'https://caddyserver.com/api/download?os=windows&arch=amd64' -OutFile $caddyExe

& $mkcertExe -install
if ($LASTEXITCODE -ne 0) { throw 'mkcert could not install its local CA into the Windows trust store.' }
& $mkcertExe -cert-file $certFile -key-file $keyFile 'studyhub.local' 'studyhub.app.local' 'localhost' '127.0.0.1' '::1'
if ($LASTEXITCODE -ne 0) { throw 'mkcert could not create the StudyHub HTTPS certificate.' }

# Caddy (LocalSystem) needs read access; only SYSTEM and Administrators retain key access.
& icacls.exe $keyFile /inheritance:r /grant:r '*S-1-5-18:R' '*S-1-5-32-544:F' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not set restrictive permissions on the local TLS private key.' }

$caddyConfig = @'
{
  admin 127.0.0.1:2019
}

http://studyhub.local, http://studyhub.app.local {
  bind 127.0.0.1
  redir https://{host}{uri} 308
}

(studyhub_https) {
  tls C:/ProgramData/StudyHub/certs/studyhub-local.pem C:/ProgramData/StudyHub/certs/studyhub-local-key.pem
  log {
    output file C:/ProgramData/StudyHub/logs/access.log {
      roll_size 10MiB
      roll_keep 5
    }
  }
  reverse_proxy 127.0.0.1:3000
}

https://studyhub.local {
  bind 127.0.0.1
  import studyhub_https
}

https://studyhub.app.local {
  bind 127.0.0.1
  import studyhub_https
}
'@
[System.IO.File]::WriteAllText($caddyfile, $caddyConfig, [System.Text.UTF8Encoding]::new($false))
& $caddyExe validate --config $caddyfile --adapter caddyfile
if ($LASTEXITCODE -ne 0) { throw 'Caddy rejected the generated configuration. StudyHub has not been restarted.' }

$hostsPath = Join-Path $env:SystemRoot 'System32\drivers\etc\hosts'
$hostText = [System.IO.File]::ReadAllText($hostsPath)
$newline = if ($hostText.Contains("`r`n")) { "`r`n" } else { "`n" }
$hostLines = @($hostText -split "`r?`n" | Where-Object { $_ -notmatch '(?i)\bstudyhub\.local\b|\bstudyhub\.app\.local\b' })
$hostLines += '127.0.0.1 studyhub.local studyhub.app.local'
[System.IO.File]::WriteAllText($hostsPath, (($hostLines -join $newline).TrimEnd() + $newline), [System.Text.UTF8Encoding]::new($false))
Clear-DnsClientCache

& $pm2 delete studyhub 2>$null
& $pm2 save --force

$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
$binPath = '"{0}" run --config "{1}" --adapter caddyfile' -f $caddyExe, $caddyfile
if (-not $service) {
  & sc.exe create $serviceName 'binPath=' $binPath 'start=' 'auto' 'obj=' 'LocalSystem' 'DisplayName=' 'StudyHub HTTPS Reverse Proxy' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not register the Caddy Windows service.' }
} else {
  & sc.exe config $serviceName 'binPath=' $binPath 'start=' 'auto' 'obj=' 'LocalSystem' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not update the existing StudyHub Caddy service.' }
}
& sc.exe failure $serviceName reset= 86400 actions= restart/5000/restart/15000/none/0 | Out-Null
if ((Get-Service -Name $serviceName).Status -eq 'Running') { & sc.exe stop $serviceName | Out-Null; Start-Sleep -Seconds 2 }
& sc.exe start $serviceName | Out-Null
Start-Sleep -Seconds 3
if ((Get-Service -Name $serviceName).Status -ne 'Running') { throw 'Caddy service did not reach Running. Check Event Viewer and logs under C:\ProgramData\StudyHub.' }

$control = Join-Path $projectRoot 'scripts\windows\studyhub-control.ps1'
& $control -Action start
if ($LASTEXITCODE -ne 0) { throw 'Caddy is installed, but StudyHub failed its HTTPS health check. Use status-studyhub-https.bat and restart-studyhub.bat.' }

Write-Output 'HTTPS is installed for studyhub.local and studyhub.app.local.'
Write-Output 'Caddy is an Automatic Windows service; StudyHub remains a separate PM2 process managed by its existing logon task.'
Write-Output 'The mkcert root CA private key remains in the current Windows user profile and was not copied into the project.'
