@echo off
powershell.exe -NoProfile -File "%~dp0Start-Museum.ps1" -Stop
if errorlevel 1 pause
