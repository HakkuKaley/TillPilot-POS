@echo off
cd /d "%~dp0"
start "" /b powershell.exe -NoProfile -Command "for ($i=0; $i -lt 60; $i++) { try {Invoke-WebRequest -UseBasicParsing http://127.0.0.1:4317 -TimeoutSec 1 | Out-Null; break} catch {Start-Sleep -Milliseconds 500} }; Start-Process 'http://127.0.0.1:4317'"
call npm.cmd run demo
pause

