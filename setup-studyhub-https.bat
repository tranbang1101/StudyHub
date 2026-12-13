@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\windows\install-studyhub-https.ps1"
if errorlevel 1 (
  echo.
  echo HTTPS setup failed. See the message above; no API key or certificate is stored in Git.
  pause
  exit /b 1
)
echo.
echo HTTPS setup completed. Open https://studyhub.local
pause
