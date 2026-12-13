@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\windows\install-studyhub-local.ps1"
if errorlevel 1 (
  echo.
  echo Setup failed. If this is the first install, right-click this file and choose Run as administrator.
  pause
  exit /b 1
)
echo.
echo Setup complete. Browser: http://studyhub.local
pause
