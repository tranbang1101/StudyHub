@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\windows\studyhub-https-control.ps1" -Action restart
if errorlevel 1 pause
