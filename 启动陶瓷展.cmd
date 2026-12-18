@echo off
setlocal
cd /d "%~dp0"
if not exist "target\restful-1.0-SNAPSHOT.war" (
    call mvn -B -ntp package
    if errorlevel 1 goto failed
)
powershell.exe -NoProfile -File "%~dp0Start-Museum.ps1"
if errorlevel 1 goto failed
exit /b 0
:failed
pause
exit /b 1
